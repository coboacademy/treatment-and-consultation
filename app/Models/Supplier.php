<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'phone_number', 'address', 'notes'])]
class Supplier extends Model
{
    public function deleteIfUnused(): bool
    {
        return self::query()
            ->whereKey($this->getKey())
            ->whereNotExists(fn ($query) => $query
                ->from('purchases')
                ->whereColumn('purchases.supplier_id', 'suppliers.id'))
            ->delete() > 0;
    }
}
