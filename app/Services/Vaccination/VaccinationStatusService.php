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
        $date = today();
        $ageDays = (int) $patient->date_of_birth->diffInDays($date);
        $rule = $this->resolveAgeRule($vaccine, $ageDays);
        $dates = [];

        foreach (array_values($rule?->dose_rules ?? []) as $index => $dose) {
            if ($index > 0) {
                $interval = $dose['interval_from_previous_dose'] ?? null;
                $unit = $dose['interval_from_previous_dose_unit'] ?? null;
                if (! is_numeric($interval) || $interval < 0 || ! in_array($unit, ['day', 'month', 'year'], true)) {
                    return [];
                }

                $date->addDays((int) VaccineAgeRule::toDays($interval, $unit));
            }

            $dates[] = $date->toDateString();
        }

        return $dates;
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
