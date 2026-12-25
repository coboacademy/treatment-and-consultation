<?php

namespace App\Models;

use App\Traits\Autocompletable;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;

#[Fillable([
    'khmer_first_name',
    'khmer_last_name',
    'first_name',
    'last_name',
    'date_of_birth',
    'address',
    'blood_group',
    'phone_number',
    'gender',
    'allergy',
    'created_by',
    'last_modifier',
    'national_id',
])]
class Patient extends Model
{
    use Autocompletable, HasFactory, SoftDeletes;

    public const NAME_FIELDS = ['id', 'khmer_first_name', 'khmer_last_name', 'first_name', 'last_name'];

    public array $autocompleteSearchable = [
        'khmer_first_name',
        'khmer_last_name',
        'first_name',
        'last_name',
        'phone_number',
    ];

    public function autocompleteLabel(): string
    {
        return "{$this->khmer_first_name} {$this->khmer_last_name}";
    }

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
        ];
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function lastModifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'last_modifier');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(PatientAttachment::class);
    }

    public function surveillance(): HasMany
    {
        return $this->hasMany(PatientSurveillance::class);
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    public function paraClinicRequests(): HasMany
    {
        return $this->hasMany(ParaClinicRequest::class);
    }

    /** @return HasMany<Charge, $this> */
    public function charges(): HasMany
    {
        return $this->hasMany(Charge::class);
    }

    /** @return HasMany<Invoice, $this> */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function scopeWithVisitStartedOn(Builder $query, Carbon $until): void
    {
        $query->whereIn('patients.id', Visit::query()
            ->select('patient_id')
            ->whereBetween('created_at', [
                $until->copy()->startOfDay()->setTimezone(config('app.timezone')),
                $until->copy()->setTimezone(config('app.timezone')),
            ]));
    }

    public function visits(): HasMany
    {
        return $this->hasMany(Visit::class);
    }

    public function startVisit(User $user): Visit
    {
        return $this->visits()->create([
            'type' => 'OPD',
            'status' => 'active',
            'created_by' => $user->id,
        ]);
    }

    /** @return HasMany<Appointment, $this> */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function vaccinations(): HasMany
    {
        return $this->hasMany(PatientVaccination::class);
    }

    public function vaccineCourses(): HasMany
    {
        return $this->hasMany(VaccineCourse::class);
    }

    public function medicineDispensings(): HasMany
    {
        return $this->hasMany(MedicineDispensing::class);
    }

    public function getAgeInMonthsAttribute(): int
    {
        return (int) $this->date_of_birth->diffInMonths(now());
    }

    /**
     * @param  Collection<int, Vaccine>  $vaccines
     * @return list<array<string, mixed>>
     */
    public function vaccineAlerts(Collection $vaccines, Carbon $until): array
    {
        $this->loadMissing(['vaccineCourses.doses', 'vaccinations']);

        $courseAlerts = $this->vaccineCourses
            ->map(fn (VaccineCourse $course) => $course->nextDoseAlert())
            ->filter();

        $ageBasedAlerts = $vaccines
            ->whereNotIn('id', $this->vaccineCourses->pluck('vaccine_id'))
            ->map(function (Vaccine $vaccine) {
                $nextDose = $this->nextDoseForVaccine($vaccine);

                return [
                    'vaccine_name' => $vaccine->name,
                    'dose_number' => $nextDose['next_dose_number'],
                    'doses_completed' => $nextDose['doses_completed'],
                    'total_doses' => $nextDose['total_doses'],
                    'due_date' => $nextDose['next_dose_due_date'],
                ];
            });

        return collect([...$courseAlerts, ...$ageBasedAlerts])
            ->filter(fn (array $alert) => $alert['due_date'] !== null
                && $alert['due_date'] <= $until->toDateString())
            ->sortBy('vaccine_name')
            ->values()
            ->all();
    }

    public function nextDoseForVaccine(Vaccine $vaccine): array
    {
        $today = now(config('app.clinic_timezone'))->toDateString();
        $ageDays = (int) $this->date_of_birth->diffInDays($today);

        $rule = $vaccine->ageRules
            ->sortBy(fn (VaccineAgeRule $r) => VaccineAgeRule::toDays($r->min_age, $r->min_age_unit))
            ->first(fn (VaccineAgeRule $r) => $r->coversAgeInDays($ageDays));

        if (! $rule) {
            return [
                'eligible' => false,
                'doses_completed' => 0,
                'total_doses' => 0,
                'next_dose_number' => null,
                'next_dose_due_date' => null,
            ];
        }

        $doseRules = array_values($rule->dose_rules ?? []);
        $totalDoses = count($doseRules);

        $vaccinations = $this->relationLoaded('vaccinations')
            ? $this->vaccinations->where('vaccine_id', $vaccine->id)->sortBy('id')
            : $this->vaccinations()->where('vaccine_id', $vaccine->id)->orderBy('id')->get();

        $dosesCompleted = min((int) $vaccinations->max('dose_number'), $totalDoses);

        if ($dosesCompleted >= $totalDoses) {
            return [
                'eligible' => true,
                'doses_completed' => $totalDoses,
                'total_doses' => $totalDoses,
                'next_dose_number' => null,
                'next_dose_due_date' => null,
            ];
        }

        $nextDoseNumber = $dosesCompleted + 1;
        $nextDoseDef = $doseRules[$nextDoseNumber - 1] ?? null;

        if (! $nextDoseDef) {
            return [
                'eligible' => true,
                'doses_completed' => $dosesCompleted,
                'total_doses' => $totalDoses,
                'next_dose_number' => null,
                'next_dose_due_date' => null,
            ];
        }

        if ($dosesCompleted === 0) {
            $dueDate = Carbon::parse($today);
        } else {
            $countsFromFirst = ($nextDoseDef['interval_from'] ?? null) === 'first';
            $firstDose = $vaccinations->firstWhere('dose_number', 1);
            $startDose = $countsFromFirst && $firstDose ? $firstDose : $vaccinations->last();

            $dueDate = Carbon::parse($startDose->administered_date)
                ->addDays((int) round(VaccineAgeRule::toDays(
                    $nextDoseDef['interval'] ?? 0,
                    $nextDoseDef['interval_unit'] ?? null,
                )));
        }

        return [
            'eligible' => true,
            'doses_completed' => $dosesCompleted,
            'total_doses' => $totalDoses,
            'next_dose_number' => $nextDoseNumber,
            'next_dose_due_date' => $dueDate->toDateString(),
        ];
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (self $patient) {
            if (! $patient->created_by && Auth::check()) {
                $patient->created_by = Auth::id();
            }
        });
    }
}
