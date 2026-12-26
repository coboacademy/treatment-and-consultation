<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['name', 'description'])]
class Unit extends Model
{
    public function dosageForms(): BelongsToMany
    {
        return $this->belongsToMany(DosageForm::class);
    }

    public function deleteIfNotInStock(): bool
    {
        return self::query()
            ->whereKey($this->getKey())
            ->whereNotExists(fn ($query) => $query
                ->from('medicines')
                ->join('medicine_batches', 'medicine_batches.medicine_id', '=', 'medicines.id')
                ->whereColumn('medicines.unit_id', 'units.id'))
            ->delete() > 0;
    }
}
