<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

#[Fillable(['name', 'strength', 'dosage_form', 'unit_id', 'unit_price'])]
class Medicine extends Model
{
    use HasFactory, SoftDeletes;

    /** @var list<string> */
    public const REFERENCING_TABLES = [
        'medication_orders',
        'medicine_dispensings',
        'prescription_items',
    ];

    protected function casts(): array
    {
        return [
            'stock_quantity' => 'float',
        ];
    }

    /** @return Attribute<string, never> */
    protected function label(): Attribute
    {
        return Attribute::get(
            fn (): string => trim("{$this->name} {$this->strength}").' ('.Str::ucfirst($this->dosage_form).')'
        );
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function adjustStock(float $change): bool
    {
        $newQuantity = sprintf('round(stock_quantity + %.2F, 2)', $change);

        return self::withTrashed()
            ->whereKey($this->getKey())
            ->whereRaw("$newQuantity >= 0")
            ->update(['stock_quantity' => DB::raw($newQuantity)]) > 0;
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
