<?php

namespace App\Services\Vaccination;

use App\Models\Patient;
use App\Models\Vaccine;
use App\Models\VaccineAgeRule;

class VaccinationStatusService
{
    /** @return list<string> */
    public function standardDates(Patient $patient, Vaccine $vaccine): array
    {
        $ageDays = (int) $patient->date_of_birth->diffInDays(today());
        $rule = $this->resolveAgeRule($vaccine, $ageDays);
        $offsets = VaccineAgeRule::doseOffsets($rule?->dose_rules ?? []) ?? [];

        return array_map(fn (int $days) => today()->addDays($days)->toDateString(), $offsets);
    }

    public function resolveAgeRule(Vaccine $vaccine, int $ageDays): ?VaccineAgeRule
    {
        $rules = $vaccine->relationLoaded('ageRules')
            ? $vaccine->ageRules
            : $vaccine->ageRules()->get();

        return $rules
            ->sortBy(fn (VaccineAgeRule $rule) => VaccineAgeRule::toDays($rule->min_age, $rule->min_age_unit))
            ->first(fn (VaccineAgeRule $rule) => $rule->coversAgeInDays($ageDays));
    }
}
