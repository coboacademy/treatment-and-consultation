<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'vaccine_id',
    'lot_number',
    'expiry_date',
    'received_quantity',
    'used_quantity',
    'unit_cost',
    'received_at',
    'is_active',
    'notes',
    'created_by',
])]
class VaccineLot extends Model
{
    protected function casts(): array
    {
        return [
            'expiry_date' => 'date',
            'received_at' => 'date',
            'received_quantity' => 'integer',
            'used_quantity' => 'integer',
            'unit_cost' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function vaccinations(): HasMany
    {
        return $this->hasMany(PatientVaccination::class);
    }

    public function getRemainingQuantityAttribute(): int
    {
        return max(0, $this->received_quantity - $this->used_quantity);
    }

    public function scopeUsable(Builder $query): Builder
    {
        return $query
            ->where('is_active', true)
            ->whereDate('expiry_date', '>=', now()->toDateString())
            ->whereColumn('used_quantity', '<', 'received_quantity');
    }
}
