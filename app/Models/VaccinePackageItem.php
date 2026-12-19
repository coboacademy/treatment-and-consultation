<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'vaccine_package_id',
    'vaccine_id',
    'doses',
])]
class VaccinePackageItem extends Model
{
    protected function casts(): array
    {
        return [
            'doses' => 'integer',
        ];
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(VaccinePackage::class, 'vaccine_package_id');
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }
}
