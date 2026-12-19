<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'series_id',
    'visit_id',
    'vaccine_lot_id',
    'screening_id',
    'patient_id',
    'vaccine_id',
    'dose_number',
    'source',
    'source_facility',
    'fee',
    'covered_by_package',
    'administered_date',
    'notes',
    'administered_by',
])]
class PatientVaccination extends Model
{
    protected function casts(): array
    {
        return [
            'administered_date' => 'date',
            'fee' => 'decimal:2',
            'covered_by_package' => 'boolean',
        ];
    }

    public function series(): BelongsTo
    {
        return $this->belongsTo(VaccinationSeries::class, 'series_id');
    }

    public function visit(): BelongsTo
    {
        return $this->belongsTo(Visit::class);
    }

    public function lot(): BelongsTo
    {
        return $this->belongsTo(VaccineLot::class, 'vaccine_lot_id');
    }

    public function screening(): BelongsTo
    {
        return $this->belongsTo(VaccinationScreening::class, 'screening_id');
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function administeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'administered_by');
    }
}
