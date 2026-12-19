<?php

namespace App\Services\Vaccination;

use App\Models\Patient;
use App\Models\VaccinationSeries;
use App\Models\Vaccine;
use App\Models\VaccineAgeRule;
use Carbon\Carbon;

class VaccinationStatusService
{
    public function latestSeries(Patient $patient, Vaccine $vaccine): ?VaccinationSeries
    {
        return VaccinationSeries::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->orderByRaw("CASE WHEN status = 'active' THEN 0 ELSE 1 END")
            ->latest('id')
            ->first();
    }

    public function activeSeries(Patient $patient, Vaccine $vaccine): ?VaccinationSeries
    {
        return VaccinationSeries::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->where('status', 'active')
            ->latest('id')
            ->first();
    }

    public function for(Patient $patient, Vaccine $vaccine, ?VaccinationSeries $series = null): array
    {
        $series ??= $this->latestSeries($patient, $vaccine);
        $ageDays = (int) $patient->date_of_birth->diffInDays(now());

        $ageRule = $this->resolveAgeRule($vaccine, $ageDays);

        if (! $ageRule) {
            return $this->result($series, 'not_eligible', false, 0, 0, null, null, $ageDays, null);
        }

        $doseRules = array_values($ageRule->dose_rules ?? []);
        $totalDoses = count($doseRules);

        if ($series && in_array($series->status, ['interrupted', 'invalid'], true)) {
            return $this->result($series, $series->status, true, $totalDoses, $totalDoses, null, null, $ageDays, $ageRule->id);
        }

        if ($series && $series->status === 'completed') {
            return $this->result($series, 'complete', true, $totalDoses, $totalDoses, null, null, $ageDays, $ageRule->id);
        }

        $vaccinations = $this->seriesVaccinations($patient, $vaccine, $series);
        $dosesCompleted = min((int) ($vaccinations->max('dose_number') ?? 0), $totalDoses);

        if ($totalDoses === 0 || $dosesCompleted >= $totalDoses) {
            return $this->result($series, 'complete', true, $totalDoses, $totalDoses, null, null, $ageDays, $ageRule->id);
        }

        if ($dosesCompleted === 0) {
            return $this->result(
                $series,
                $series ? 'due' : 'no_history',
                true,
                0,
                $totalDoses,
                1,
                now()->toDateString(),
                $ageDays,
                $ageRule->id,
            );
        }

        $nextDoseNumber = $dosesCompleted + 1;
        $nextDoseDefinition = $doseRules[$nextDoseNumber - 1] ?? null;

        if (! $nextDoseDefinition) {
            return $this->result($series, 'complete', true, $totalDoses, $totalDoses, null, null, $ageDays, $ageRule->id);
        }

        $lastDose = $vaccinations->last();
        $dueDate = Carbon::parse($lastDose->administered_date)->addDays((int) round(
            VaccineAgeRule::toDays(
                $nextDoseDefinition['interval_from_previous_dose'] ?? 0,
                $nextDoseDefinition['interval_from_previous_dose_unit'] ?? null,
            ),
        ));

        $status = $dueDate->lte(now()->startOfDay()) ? 'due' : 'too_early';

        return $this->result(
            $series,
            $status,
            true,
            $dosesCompleted,
            $totalDoses,
            $nextDoseNumber,
            $dueDate->toDateString(),
            $ageDays,
            $ageRule->id,
        );
    }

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

    private function seriesVaccinations(Patient $patient, Vaccine $vaccine, ?VaccinationSeries $series)
    {
        if ($series) {
            return $series->vaccinations()
                ->where('vaccine_id', $vaccine->id)
                ->orderBy('dose_number')
                ->orderBy('id')
                ->get();
        }

        return $patient->vaccinations()
            ->where('vaccine_id', $vaccine->id)
            ->orderBy('dose_number')
            ->orderBy('id')
            ->get();
    }

    private function result(
        ?VaccinationSeries $series,
        string $status,
        bool $eligible,
        int $dosesCompleted,
        int $totalDoses,
        ?int $nextDoseNumber,
        ?string $nextDoseDueDate,
        int $ageDays,
        ?int $ageRuleId,
    ): array {
        return [
            'series_id' => $series?->id,
            'series_status' => $series?->status,
            'status' => $status,
            'eligible' => $eligible,
            'doses_completed' => $dosesCompleted,
            'total_doses' => $totalDoses,
            'next_dose_number' => $nextDoseNumber,
            'next_dose_due_date' => $nextDoseDueDate,
            'age_days' => $ageDays,
            'age_rule_id' => $ageRuleId,
        ];
    }
}
