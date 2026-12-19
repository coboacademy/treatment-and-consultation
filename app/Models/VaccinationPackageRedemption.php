<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'patient_vaccine_package_item_id',
    'patient_vaccination_id',
    'redeemed_at',
    'redeemed_by',
])]
class VaccinationPackageRedemption extends Model
{
    protected function casts(): array
    {
        return [
            'redeemed_at' => 'datetime',
        ];
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(PatientVaccinePackageItem::class, 'patient_vaccine_package_item_id');
    }

    public function vaccination(): BelongsTo
    {
        return $this->belongsTo(PatientVaccination::class, 'patient_vaccination_id');
    }

    public function redeemedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'redeemed_by');
    }
}
