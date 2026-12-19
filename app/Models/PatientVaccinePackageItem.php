<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'patient_vaccine_package_id',
    'vaccine_id',
    'doses_total',
    'doses_used',
])]
class PatientVaccinePackageItem extends Model
{
    protected function casts(): array
    {
        return [
            'doses_total' => 'integer',
            'doses_used' => 'integer',
        ];
    }

    public function patientPackage(): BelongsTo
    {
        return $this->belongsTo(PatientVaccinePackage::class, 'patient_vaccine_package_id');
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(VaccinationPackageRedemption::class);
    }

    public function getRemainingDosesAttribute(): int
    {
        return max(0, $this->doses_total - $this->doses_used);
    }
}
