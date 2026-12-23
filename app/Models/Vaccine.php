<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;

#[Fillable(['name', 'description', 'created_by'])]
class Vaccine extends Model
{
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function ageRules(): HasMany
    {
        return $this->hasMany(VaccineAgeRule::class);
    }

    public function patientVaccinations(): HasMany
    {
        return $this->hasMany(PatientVaccination::class);
    }

    public function lots(): HasMany
    {
        return $this->hasMany(VaccineLot::class);
    }

    public function vaccinationSeries(): HasMany
    {
        return $this->hasMany(VaccinationSeries::class);
    }

    public function packageItems(): HasMany
    {
        return $this->hasMany(VaccinePackageItem::class);
    }

    /**
     * Save the given age rules and delete the ones that are no longer listed.
     *
     * @param  list<array<string, mixed>>  $ageRules
     */
    public function syncAgeRules(array $ageRules): void
    {
        $keptIds = Arr::whereNotNull(Arr::pluck($ageRules, 'id'));

        $this->ageRules()->whereNotIn('id', $keptIds)->delete();

        foreach ($ageRules as $ageRule) {
            $this->ageRules()->updateOrCreate(
                ['id' => $ageRule['id'] ?? null],
                ['max_age' => null, ...Arr::except($ageRule, 'id')],
            );
        }
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (self $vaccine) {
            if (! $vaccine->created_by && Auth::check()) {
                $vaccine->created_by = Auth::id();
            }
        });
    }
}
