<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

#[Fillable(['name', 'strength', 'dosage_form', 'unit_id', 'unit_price'])]
class Medicine extends Model
{
    use HasFactory, SoftDeletes;

    /** @var list<string> */
    public const REFERENCING_TABLES = [
        'medication_orders',
        'medicine_batches',
        'medicine_dispensings',
        'prescription_items',
    ];

    /** @return Attribute<string, never> */
    protected function label(): Attribute
    {
        return Attribute::get(
            fn (): string => trim("{$this->name} {$this->strength}").' ('.Str::ucfirst($this->dosage_form).')'
        );
    }

    /** @return Attribute<float, never> */
    protected function stockQuantity(): Attribute
    {
        return Attribute::get(fn (mixed $quantity): float => round((float) $quantity, 2));
    }

    /** @return Attribute<float, never> */
    protected function expiredQuantity(): Attribute
    {
        return Attribute::get(fn (mixed $quantity): float => round((float) $quantity, 2));
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /** @return HasMany<MedicineBatch, $this> */
    public function batches(): HasMany
    {
        return $this->hasMany(MedicineBatch::class);
    }

    /** @return HasManyThrough<StockMovement, MedicineBatch, $this> */
    public function stockMovements(): HasManyThrough
    {
        return $this->hasManyThrough(StockMovement::class, MedicineBatch::class);
    }

    public function scopeWithStock(Builder $query): void
    {
        $query
            ->withSum(['batches as stock_quantity' => fn (Builder $batches) => $batches->usable()], 'remaining_quantity')
            ->withSum(['batches as expired_quantity' => fn (Builder $batches) => $batches->expired()], 'remaining_quantity');
    }

    public function deleteIfUnused(): bool
    {
        $query = self::query()->whereKey($this->getKey());

        foreach (self::REFERENCING_TABLES as $table) {
            $query->whereNotExists(fn ($reference) => $reference
                ->from($table)
                ->whereColumn("$table.medicine_id", 'medicines.id'));
        }

        return $query->delete() > 0;
    }
}
