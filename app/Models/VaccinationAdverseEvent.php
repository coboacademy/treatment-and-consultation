<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'patient_id',
    'visit_id',
    'patient_vaccination_id',
    'vaccine_id',
    'reaction',
    'severity',
    'action_taken',
    'reported',
    'reported_at',
    'recorded_by',
])]
class VaccinationAdverseEvent extends Model
{
    protected function casts(): array
    {
        return [
            'reported' => 'boolean',
            'reported_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function visit(): BelongsTo
    {
        return $this->belongsTo(Visit::class);
    }

    public function vaccination(): BelongsTo
    {
        return $this->belongsTo(PatientVaccination::class, 'patient_vaccination_id');
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
