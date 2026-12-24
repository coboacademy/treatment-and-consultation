<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['batch_number', 'expiry_date', 'unit_cost'])]
class MedicineBatch extends Model
{
    use HasFactory;

    public const EXPIRING_DAYS = 90;

    protected function casts(): array
    {
        return [
            'expiry_date' => 'date:Y-m-d',
            'unit_cost' => 'float',
            'remaining_quantity' => 'float',
        ];
    }

    /** @return BelongsTo<Medicine, $this> */
    public function medicine(): BelongsTo
    {
        return $this->belongsTo(Medicine::class);
    }

    /** @return HasMany<StockMovement, $this> */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function scopeUsable(Builder $query): void
    {
        $query->where(fn (Builder $query) => $query
            ->whereNull('expiry_date')
            ->orWhereDate('expiry_date', '>=', self::today()));
    }

    public function scopeExpired(Builder $query): void
    {
        $query->whereDate('expiry_date', '<', self::today());
    }

    public function scopeExpiring(Builder $query): void
    {
        $query
            ->whereDate('expiry_date', '>=', self::today())
            ->whereDate('expiry_date', '<=', self::today(self::EXPIRING_DAYS));
    }

    public function scopeInStock(Builder $query): void
    {
        $query->where('remaining_quantity', '>', 0);
    }

    public function scopeFirstToExpire(Builder $query): void
    {
        $query->orderByRaw('expiry_date is not null')->orderBy('expiry_date')->orderBy('id');
    }

    public function isExpired(): bool
    {
        return $this->expiry_date !== null && $this->expiry_date->toDateString() < self::today();
    }

    private static function today(int $daysAhead = 0): string
    {
        return now(config('app.clinic_timezone'))->addDays($daysAhead)->toDateString();
    }
}
