<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\Vaccine;
use App\Services\Vaccination\VaccinationStatusService;
use Database\Seeders\VaccineSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class VaccineSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeding_twice_keeps_five_vaccines_and_local_edits(): void
    {
        $this->seed(VaccineSeeder::class);
        $vaccine = Vaccine::firstWhere('name', 'Hepatitis A (HAVRIX)');
        $vaccine->update(['description' => 'Edited by the clinic']);
        $vaccine->ageRules()->first()->delete();

        $this->seed(VaccineSeeder::class);

        $this->assertDatabaseCount('vaccines', 5);
        $this->assertDatabaseCount('vaccine_age_rules', 9);
        $this->assertSame('Edited by the clinic', $vaccine->refresh()->description);
    }

    public static function schedules(): array
    {
        return [
            'hepatitis B child' => ['Hepatitis B (ENGERIX-B)', '2020-01-01', 0.5, [0, 30, 180]],
            'hepatitis B age 19' => ['Hepatitis B (ENGERIX-B)', '2006-06-01', 0.5, [0, 30, 180]],
            'hepatitis B adult' => ['Hepatitis B (ENGERIX-B)', '1990-01-01', 1, [0, 30, 180]],
            'hepatitis A under 1' => ['Hepatitis A (HAVRIX)', '2025-06-01', null, []],
            'hepatitis A child' => ['Hepatitis A (HAVRIX)', '2020-01-01', 0.5, [0, 180]],
            'hepatitis A adult' => ['Hepatitis A (HAVRIX)', '1990-01-01', 1, [0, 180]],
            'HPV age 8' => ['HPV 9-valent (GARDASIL 9)', '2017-06-01', null, []],
            'HPV age 14' => ['HPV 9-valent (GARDASIL 9)', '2011-06-01', 0.5, [0, 180]],
            'HPV age 45' => ['HPV 9-valent (GARDASIL 9)', '1980-06-01', 0.5, [0, 60, 180]],
            'HPV age 46' => ['HPV 9-valent (GARDASIL 9)', '1979-06-01', null, []],
            'varicella child' => ['Varicella (VARIVAX)', '2020-01-01', 0.5, [0, 90]],
            'varicella adult' => ['Varicella (VARIVAX)', '1990-01-01', 0.5, [0, 28]],
            'encephalitis under 3' => ['Japanese encephalitis (IXIARO)', '2024-01-01', 0.25, [0, 28]],
            'encephalitis adult' => ['Japanese encephalitis (IXIARO)', '1990-01-01', 0.5, [0, 28]],
        ];
    }

    /**
     * @param  list<int>  $doseDays
     */
    #[DataProvider('schedules')]
    public function test_schedule_follows_the_label(string $name, string $birthDate, ?float $amount, array $doseDays): void
    {
        $this->travelTo('2026-01-01');
        $this->seed(VaccineSeeder::class);
        $patient = Patient::factory()->create(['date_of_birth' => $birthDate]);
        $vaccine = Vaccine::firstWhere('name', $name);
        $service = app(VaccinationStatusService::class);

        $rule = $service->resolveAgeRule($vaccine, (int) $patient->date_of_birth->diffInDays(now()));

        $this->assertEquals($amount, $rule?->dose_rules[0]['amount']);
        $this->assertSame(
            array_map(fn (int $days) => today()->addDays($days)->toDateString(), $doseDays),
            $service->standardDates($patient, $vaccine),
        );
    }
}
