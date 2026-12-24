<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['medicine_batch_id', 'packs', 'units_per_pack', 'cost_per_pack'])]
class PurchaseLine extends Model
{
    protected function casts(): array
    {
        return [
            'packs' => 'integer',
            'units_per_pack' => 'float',
            'cost_per_pack' => 'decimal:2',
        ];
    }

    /** @return BelongsTo<Purchase, $this> */
    public function purchase(): BelongsTo
    {
        return $this->belongsTo(Purchase::class);
    }

    /** @return BelongsTo<MedicineBatch, $this> */
    public function batch(): BelongsTo
    {
        return $this->belongsTo(MedicineBatch::class, 'medicine_batch_id');
    }

    public function quantity(): float
    {
        return round($this->packs * $this->units_per_pack, 2);
    }

    public function unitCost(): float
    {
        return round((float) $this->cost_per_pack / $this->units_per_pack, 4);
    }

    public function total(): float
    {
        return round($this->packs * (float) $this->cost_per_pack, 2);
    }
}
