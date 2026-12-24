<?php

namespace App\Http\Requests\Concerns;

use App\Models\Vaccine;
use App\Models\VaccineAgeRule;
use Closure;

trait ValidatesVaccinePayload
{
    /**
     * @return array<string, array>
     */
    protected function vaccineRules(?Vaccine $vaccine = null): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'min:2', 'max:255', $this->uniqueName($vaccine)],
            'description' => ['nullable', 'string', 'max:2000'],
            'price' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'age_rules' => ['required', 'array', 'min:1', 'max:20'],
            'age_rules.*.min_age' => ['required', 'integer', 'min:0', 'max:100000'],
            'age_rules.*.min_age_unit' => ['required', 'string', 'in:day,month,year'],
            'age_rules.*.max_age' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'age_rules.*.max_age_unit' => ['nullable', 'string', 'in:day,month,year'],
            'age_rules.*.dose_rules' => ['required', 'array', 'min:1', 'max:20'],
            'age_rules.*.dose_rules.*.interval' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'age_rules.*.dose_rules.*.interval_unit' => ['nullable', 'string', 'in:day,month,year'],
            'age_rules.*.dose_rules.*.interval_from' => ['required', 'string', 'in:previous,first'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            foreach ((array) $this->input('age_rules', []) as $ageIndex => $ageRule) {
                if (! is_array($ageRule)) {
                    continue;
                }

                $this->validateAgeRange($validator, (int) $ageIndex, $ageRule);
                $this->validateDoseIntervals($validator, (int) $ageIndex, $ageRule);
            }

            $this->validateAgeOverlaps($validator);
        });
    }

    private function uniqueName(?Vaccine $vaccine): Closure
    {
        return function (string $attribute, string $value, Closure $fail) use ($vaccine): void {
            $isTaken = Vaccine::whereRaw('lower(name) = lower(?)', [$value])
                ->when($vaccine, fn ($query) => $query->whereKeyNot($vaccine->getKey()))
                ->exists();

            if ($isTaken) {
                $fail('validation.unique')->translate();
            }
        };
    }

    private function validateAgeOverlaps($validator): void
    {
        $ranges = [];

        foreach ((array) $this->input('age_rules', []) as $ageIndex => $ageRule) {
            $range = is_array($ageRule) ? $this->ageRangeInDays($ageRule) : null;

            if ($range === null) {
                continue;
            }

            [$min, $max] = $range;

            foreach ($ranges as $otherIndex => [$otherMin, $otherMax]) {
                if ($min === $otherMin || ($min < $otherMax && $otherMin < $max)) {
                    $validator->errors()->add(
                        "age_rules.$ageIndex.min_age",
                        'This age range overlaps age rule '.($otherIndex + 1).'.'
                    );

                    break;
                }
            }

            $ranges[$ageIndex] = $range;
        }
    }

    /**
     * @return array{float, float}|null
     */
    private function ageRangeInDays(array $ageRule): ?array
    {
        $minAge = $ageRule['min_age'] ?? null;
        $maxAge = $ageRule['max_age'] ?? null;
        $hasMaxAge = $maxAge !== null && $maxAge !== '';

        if (! is_numeric($minAge) || ! $this->isAgeUnit($ageRule['min_age_unit'] ?? null)) {
            return null;
        }

        if ($hasMaxAge && (! is_numeric($maxAge) || ! $this->isAgeUnit($ageRule['max_age_unit'] ?? null))) {
            return null;
        }

        return [
            VaccineAgeRule::toDays($minAge, $ageRule['min_age_unit']),
            $hasMaxAge ? VaccineAgeRule::toDays($maxAge, $ageRule['max_age_unit']) : INF,
        ];
    }

    private function validateAgeRange($validator, int $ageIndex, array $ageRule): void
    {
        $minAge = $ageRule['min_age'] ?? null;
        $minUnit = $ageRule['min_age_unit'] ?? null;
        $maxAge = $ageRule['max_age'] ?? null;
        $maxUnit = $ageRule['max_age_unit'] ?? null;
        $hasMaxAge = $maxAge !== null && $maxAge !== '';

        if ($hasMaxAge && ($maxUnit === null || $maxUnit === '')) {
            $validator->errors()->add(
                "age_rules.$ageIndex.max_age_unit",
                'The max age unit is required when max age is set.'
            );

            return;
        }

        if (! $hasMaxAge
            || $minAge === null
            || $minAge === ''
            || ! is_numeric($minAge)
            || ! is_numeric($maxAge)
            || ! $this->isAgeUnit($minUnit)
            || ! $this->isAgeUnit($maxUnit)
        ) {
            return;
        }

        if (VaccineAgeRule::toDays($maxAge, $maxUnit) < VaccineAgeRule::toDays($minAge, $minUnit)) {
            $validator->errors()->add(
                "age_rules.$ageIndex.max_age",
                'The max age must be greater than or equal to the min age.'
            );
        }
    }

    private function validateDoseIntervals($validator, int $ageIndex, array $ageRule): void
    {
        $doseRules = $ageRule['dose_rules'] ?? null;

        if (! is_array($doseRules)) {
            return;
        }

        foreach ($doseRules as $doseIndex => $doseRule) {
            if ($doseIndex === 0 || ! is_array($doseRule)) {
                continue;
            }

            $interval = $doseRule['interval'] ?? null;
            $intervalUnit = $doseRule['interval_unit'] ?? null;

            if ($interval === null || $interval === '') {
                $validator->errors()->add(
                    "age_rules.$ageIndex.dose_rules.$doseIndex.interval",
                    'The interval is required.'
                );
            } elseif (is_numeric($interval) && $interval < 1) {
                $validator->errors()->add(
                    "age_rules.$ageIndex.dose_rules.$doseIndex.interval",
                    'The interval must be at least 1.'
                );
            }

            if ($intervalUnit === null || $intervalUnit === '') {
                $validator->errors()->add(
                    "age_rules.$ageIndex.dose_rules.$doseIndex.interval_unit",
                    'The interval unit is required.'
                );
            }
        }

        $offsets = VaccineAgeRule::doseOffsets($doseRules) ?? [];

        foreach ($offsets as $doseIndex => $offset) {
            if ($doseIndex > 0 && $offset < $offsets[$doseIndex - 1]) {
                $validator->errors()->add(
                    "age_rules.$ageIndex.dose_rules.$doseIndex.interval",
                    'This dose must not be due before the previous dose.'
                );
            }
        }
    }

    private function isAgeUnit(mixed $unit): bool
    {
        return in_array($unit, ['day', 'month', 'year'], true);
    }
}
