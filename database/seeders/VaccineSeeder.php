<?php

namespace Database\Seeders;

use App\Models\Unit;
use App\Models\Vaccine;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class VaccineSeeder extends Seeder
{
    public function run(): void
    {
        $millilitreId = Unit::firstOrCreate(['name' => 'mL'], ['description' => 'Milliliters'])->id;

        $vaccines = [
            [
                'name' => 'Hepatitis B (ENGERIX-B)',
                'description' => 'Prevents hepatitis B. IM. 3 doses at 0, 1 and 6 months. Hemodialysis patients need a different schedule. Source: FDA label, DailyMed, May 2026.',
                'age_rules' => [
                    $this->ageRule([0, 'day'], [20, 'year'], 0.5, $millilitreId, [[1, 'month'], [5, 'month']]),
                    $this->ageRule([20, 'year'], null, 1, $millilitreId, [[1, 'month'], [5, 'month']]),
                ],
            ],
            [
                'name' => 'Hepatitis A (HAVRIX)',
                'description' => 'Prevents hepatitis A. IM. 1 dose, then a booster 6 to 12 months later. Source: FDA label, DailyMed, May 2026.',
                'age_rules' => [
                    $this->ageRule([1, 'year'], [19, 'year'], 0.5, $millilitreId, [[6, 'month']]),
                    $this->ageRule([19, 'year'], null, 1, $millilitreId, [[6, 'month']]),
                ],
            ],
            [
                'name' => 'HPV 9-valent (GARDASIL 9)',
                'description' => 'Prevents HPV-related cancers and genital warts. IM. Age 9-14: 2 doses, 6 to 12 months apart. Age 15-45: 3 doses at 0, 2 and 6 months. Source: FDA label, DailyMed, July 2026.',
                'age_rules' => [
                    $this->ageRule([9, 'year'], [15, 'year'], 0.5, $millilitreId, [[6, 'month']]),
                    $this->ageRule([15, 'year'], [46, 'year'], 0.5, $millilitreId, [[2, 'month'], [4, 'month']]),
                ],
            ],
            [
                'name' => 'Varicella (VARIVAX)',
                'description' => 'Prevents chickenpox. Live vaccine. IM or SC. Age 1-12: dose 1 at 12-15 months, dose 2 at 4-6 years, at least 3 months apart. Age 13 and over: 2 doses at least 4 weeks apart. Source: FDA label, DailyMed, December 2026.',
                'age_rules' => [
                    $this->ageRule([1, 'year'], [13, 'year'], 0.5, $millilitreId, [[3, 'month']]),
                    $this->ageRule([13, 'year'], null, 0.5, $millilitreId, [[28, 'day']]),
                ],
            ],
            [
                'name' => 'Japanese encephalitis (IXIARO)',
                'description' => 'Prevents Japanese encephalitis. IM. 2 doses, 28 days apart. Source: FDA label, DailyMed, December 2022.',
                'age_rules' => [
                    $this->ageRule([2, 'month'], [3, 'year'], 0.25, $millilitreId, [[28, 'day']]),
                    $this->ageRule([3, 'year'], null, 0.5, $millilitreId, [[28, 'day']]),
                ],
            ],
        ];

        DB::transaction(function () use ($vaccines) {
            foreach ($vaccines as $attributes) {
                $vaccine = Vaccine::firstOrCreate(
                    ['name' => $attributes['name']],
                    ['description' => $attributes['description']]
                );

                if ($vaccine->wasRecentlyCreated) {
                    $vaccine->ageRules()->createMany($attributes['age_rules']);
                }
            }
        });
    }

    /**
     * @param  array{int, string}  $minAge
     * @param  array{int, string}|null  $maxAge
     * @param  list<array{int, string}>  $intervals
     * @return array<string, mixed>
     */
    private function ageRule(array $minAge, ?array $maxAge, float $amount, int $unitId, array $intervals): array
    {
        return [
            'min_age' => $minAge[0],
            'min_age_unit' => $minAge[1],
            'max_age' => $maxAge[0] ?? null,
            'max_age_unit' => $maxAge[1] ?? 'year',
            'dose_rules' => array_map(fn (array $interval) => [
                'amount' => $amount,
                'amount_unit_id' => $unitId,
                'interval_from_previous_dose' => $interval[0],
                'interval_from_previous_dose_unit' => $interval[1],
            ], [[null, null], ...$intervals]),
        ];
    }
}
