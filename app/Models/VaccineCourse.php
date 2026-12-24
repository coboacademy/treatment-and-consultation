<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['patient_id', 'vaccine_id', 'schedule_type', 'name', 'route', 'created_by'])]
class VaccineCourse extends Model
{
    /** @return BelongsTo<Vaccine, $this> */
    public function vaccine(): BelongsTo
    {
        return $this->belongsTo(Vaccine::class);
    }

    public function doses(): HasMany
    {
        return $this->hasMany(VaccineCourseDose::class, 'course_id')->orderBy('number');
    }

    public function nextDose(): ?VaccineCourseDose
    {
        return $this->doses->first(fn ($dose) => ! $dose->administered && ! $dose->waived_at);
    }

    /** @return array<string, mixed>|null */
    public function nextDoseAlert(): ?array
    {
        $dose = $this->closed_at ? null : $this->nextDose();

        return $dose ? [
            'vaccine_name' => $this->name,
            'dose_number' => $dose->number,
            'doses_completed' => $this->doses->whereNotNull('administered')->count(),
            'total_doses' => $this->doses->count(),
            'due_date' => $dose->scheduled,
        ] : null;
    }

    public function summary(): array
    {
        $next = $this->nextDose();
        $status = match (true) {
            $this->closed_at !== null => 'closed',
            $next !== null => 'progress',
            $this->doses->contains(fn ($dose) => $dose->waived_at !== null) => 'ended',
            default => 'completed',
        };

        return [
            'id' => $this->id,
            'name' => $this->name,
            'schedule_type' => $this->schedule_type,
            'route' => $this->route,
            'status' => $status,
            'doses' => $this->doses->map(fn ($dose) => [
                'id' => $dose->id,
                'number' => $dose->number,
                'scheduled' => $dose->scheduled,
                'administered' => $dose->administered,
                'route_id' => $dose->route_id,
                'route' => $dose->route?->name,
                'note' => $dose->note,
                'staff' => $dose->recorder?->name,
                'corrected_by' => $dose->corrector?->name,
                'corrected_at' => $dose->corrected_at?->setTimezone(config('app.clinic_timezone'))->format('Y-m-d H:i'),
                'status' => match (true) {
                    $dose->administered !== null => 'administered',
                    $dose->waived_at !== null => 'waived',
                    $this->closed_at !== null => 'closed',
                    $dose === $next => 'scheduled',
                    default => 'upcoming',
                },
            ]),
        ];
    }
}
