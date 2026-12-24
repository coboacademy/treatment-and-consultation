<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use App\Enums\AppointmentType;
use App\Enums\Permission;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

#[Fillable([
    'patient_id',
    'doctor_id',
    'visit_id',
    'appointment_date',
    'appointment_time',
    'type',
    'status',
    'notes',
    'cancel_reason',
    'created_by',
])]
class Appointment extends Model
{
    protected function casts(): array
    {
        return [
            'appointment_date' => 'date',
            'appointment_time' => 'string',
            'type' => AppointmentType::class,
            'status' => AppointmentStatus::class,
        ];
    }

    /** @return BelongsTo<Patient, $this> */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    /** @return BelongsTo<User, $this> */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /** @return BelongsTo<Visit, $this> */
    public function visit(): BelongsTo
    {
        return $this->belongsTo(Visit::class);
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @param  Builder<Appointment>  $query */
    public function scopeWithSummary(Builder $query): void
    {
        $query->with([
            'patient.vaccinations',
            'patient.vaccineCourses.doses',
            'doctor:id,name',
            'createdBy:id,name',
        ]);
    }

    /** @param  Builder<Appointment>  $query */
    public function scopeNotUpdated(Builder $query): void
    {
        $query->where('status', AppointmentStatus::Scheduled)
            ->whereDate('appointment_date', '<', self::today());
    }

    public static function today(): string
    {
        return now(config('app.clinic_timezone'))->toDateString();
    }

    /**
     * @param  Collection<int, Vaccine>  $vaccines
     * @return array<string, mixed>
     */
    public function summary(User $viewer, Collection $vaccines): array
    {
        $vaccinesDue = $this->vaccinesDue($vaccines);

        return [
            ...$this->only('id', 'type', 'status', 'visit_id', 'notes', 'cancel_reason', 'created_at'),
            'appointment_date' => $this->appointment_date->toDateString(),
            'appointment_time' => $this->appointment_time ? substr($this->appointment_time, 0, 5) : null,
            'patient' => [
                ...$this->patient->only('id', 'khmer_first_name', 'khmer_last_name'),
                'phone_number' => $viewer->can(Permission::ViewPatient) ? $this->patient->phone_number : null,
            ],
            'doctor' => $this->doctor?->only('id', 'name'),
            'has_vaccines_due' => $vaccinesDue !== [],
            'vaccines_due' => $viewer->can(Permission::ViewVaccination) ? $vaccinesDue : [],
            'created_by' => $this->createdBy?->name,
        ];
    }

    /**
     * @param  Collection<int, Vaccine>  $vaccines
     * @return list<string>
     */
    private function vaccinesDue(Collection $vaccines): array
    {
        if ($this->status !== AppointmentStatus::Scheduled) {
            return [];
        }

        return array_column($this->patient->vaccineAlerts($vaccines, $this->appointment_date), 'vaccine_name');
    }
}
