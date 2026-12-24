<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'description'])]
class Unit extends Model
{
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
