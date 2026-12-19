<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'patient_id',
    'vaccine_id',
    'status',
    'protocol_note',
    'started_at',
    'closed_at',
    'created_by',
])]
class VaccinationSeries extends Model
{
    protected $table = 'vaccination_series';

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function vaccinations(): HasMany
    {
        return $this->hasMany(PatientVaccination::class, 'series_id');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }
}
