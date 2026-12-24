<?php

namespace App\Models;

use App\Enums\StockWarning;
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

#[Fillable(['name', 'strength', 'dosage_form', 'unit_id', 'unit_price', 'low_stock_at'])]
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

    protected function casts(): array
    {
        return [
            'low_stock_at' => 'float',
            'has_expiring_stock' => 'boolean',
        ];
    }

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

    /** @return Attribute<list<StockWarning>, never> */
    protected function stockWarnings(): Attribute
    {
        return Attribute::get(fn (): array => array_values(array_filter([
            $this->low_stock_at !== null && $this->stock_quantity <= $this->low_stock_at ? StockWarning::Low : null,
            $this->has_expiring_stock ? StockWarning::Expiring : null,
            $this->expired_quantity > 0 ? StockWarning::Expired : null,
        ])));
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

    public function scopeWithStockWarnings(Builder $query): void
    {
        $query
            ->withStock()
            ->withExists(['batches as has_expiring_stock' => fn (Builder $batches) => $batches->expiring()->inStock()]);
    }

    public function scopeWhereStockWarning(Builder $query, StockWarning $warning): void
    {
        match ($warning) {
            StockWarning::Low => $query->where('low_stock_at', '>=', MedicineBatch::query()
                ->usable()
                ->whereColumn('medicine_id', 'medicines.id')
                ->selectRaw('round(coalesce(sum(remaining_quantity), 0), 2)')),
            StockWarning::Expiring => $query->whereHas('batches', fn (Builder $batches) => $batches->expiring()->inStock()),
            StockWarning::Expired => $query->whereHas('batches', fn (Builder $batches) => $batches->expired()->inStock()),
        };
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
