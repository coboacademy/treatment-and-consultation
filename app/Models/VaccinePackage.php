<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name',
    'description',
    'price',
    'validity_days',
    'is_active',
    'created_by',
])]
class VaccinePackage extends Model
{
    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'validity_days' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function items(): HasMany
    {
        return $this->hasMany(VaccinePackageItem::class);
    }

    public function patientPackages(): HasMany
    {
        return $this->hasMany(PatientVaccinePackage::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @param  list<array{vaccine_id: int, doses: int}>  $items
     */
    public function syncItems(array $items): void
    {
        $this->items()->delete();
        $this->items()->createMany($items);
    }
}
