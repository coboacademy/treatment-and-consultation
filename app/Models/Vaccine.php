<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;

#[Fillable(['name', 'description', 'price', 'created_by'])]
class Vaccine extends Model
{
    /** @var list<string> */
    public const REFERENCING_TABLES = [
        'patient_vaccinations',
        'patient_vaccine_package_items',
        'vaccination_adverse_events',
        'vaccination_screenings',
        'vaccination_series',
        'vaccine_courses',
        'vaccine_lots',
        'vaccine_package_items',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'float',
        ];
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function ageRules(): HasMany
    {
        return $this->hasMany(VaccineAgeRule::class);
    }

    /**
     * @param  list<array<string, mixed>>  $ageRules
     */
    public function syncAgeRules(array $ageRules): void
    {
        $keptIds = Arr::whereNotNull(Arr::pluck($ageRules, 'id'));

        $this->ageRules()->whereNotIn('id', $keptIds)->delete();

        foreach ($ageRules as $ageRule) {
            $this->ageRules()->updateOrCreate(
                ['id' => $ageRule['id'] ?? null],
                ['max_age' => null, ...Arr::except($ageRule, 'id')],
            );
        }
    }

    public function deleteIfUnused(): bool
    {
        $query = self::query()->whereKey($this->getKey());

        foreach (self::REFERENCING_TABLES as $table) {
            $query->whereNotExists(fn ($reference) => $reference
                ->from($table)
                ->whereColumn("$table.vaccine_id", 'vaccines.id'));
        }

        return $query->delete() > 0;
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (self $vaccine) {
            if (! $vaccine->created_by && Auth::check()) {
                $vaccine->created_by = Auth::id();
            }
        });
    }
}
