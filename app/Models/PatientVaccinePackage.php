<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'patient_id',
    'vaccine_package_id',
    'purchase_visit_id',
    'amount_paid',
    'purchased_at',
    'expires_at',
    'status',
])]
class PatientVaccinePackage extends Model
{
    protected function casts(): array
    {
        return [
            'amount_paid' => 'decimal:2',
            'purchased_at' => 'datetime',
            'expires_at' => 'date',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(VaccinePackage::class, 'vaccine_package_id');
    }

    public function purchaseVisit(): BelongsTo
    {
        return $this->belongsTo(Visit::class, 'purchase_visit_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PatientVaccinePackageItem::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }
}
