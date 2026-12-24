<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Services\Vaccination\VaccinationStatusService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VaccineFormulaTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
    }

    private function makePatient(string $dateOfBirth): Patient
    {
        return Patient::create([
            'khmer_first_name' => 'សុខ',
            'khmer_last_name' => 'ចាន់',
            'date_of_birth' => $dateOfBirth,
            'phone_number' => '0123456789',
            'gender' => 'male',
        ]);
    }

    private function addAgeRule(Vaccine $vaccine, array $minAge, ?array $maxAge, array $doseRules): void
    {
        $vaccine->ageRules()->create([
            'min_age' => $minAge[0],
            'min_age_unit' => $minAge[1],
            'max_age' => $maxAge[0],
            'max_age_unit' => $maxAge[1],
            'dose_rules' => $doseRules,
        ]);
    }

    private function giveDose(Patient $patient, Vaccine $vaccine, int $doseNumber, string $administeredDate): void
    {
        $patient->vaccinations()->create([
            'vaccine_id' => $vaccine->id,
            'dose_number' => $doseNumber,
            'administered_date' => $administeredDate,
            'administered_by' => $this->user->id,
        ]);
    }

    public function test_picks_age_rule_whose_band_covers_patient_age(): void
    {
        $vaccine = Vaccine::create(['name' => 'Mixed', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [1, 'month'], [
            ['interval' => null],
        ]);
        $this->addAgeRule($vaccine, [2, 'month'], [2, 'year'], [
            ['interval' => null],
            [
                'interval' => 1,
                'interval_unit' => 'month',
            ],
        ]);

        $infant = $this->makePatient(now()->subDays(20)->toDateString());
        $status = $infant->nextDoseForVaccine($vaccine);
        $this->assertTrue($status['eligible']);
        $this->assertSame(1, $status['total_doses']);

        $older = $this->makePatient(now()->subMonths(6)->toDateString());
        $status = $older->nextDoseForVaccine($vaccine);
        $this->assertTrue($status['eligible']);
        $this->assertSame(2, $status['total_doses']);
    }

    public function test_age_band_max_boundary_is_inclusive(): void
    {
        $vaccine = Vaccine::create(['name' => 'Boundary', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [1, 'month'], [
            ['interval' => null],
        ]);

        $onBoundary = $this->makePatient(now()->subDays(30)->toDateString());
        $this->assertTrue($onBoundary->nextDoseForVaccine($vaccine)['eligible']);

        $pastBoundary = $this->makePatient(now()->subDays(31)->toDateString());
        $this->assertFalse($pastBoundary->nextDoseForVaccine($vaccine)['eligible']);
    }

    public function test_follow_up_interval_unit_converts_months_to_days(): void
    {
        $vaccine = Vaccine::create(['name' => 'Monthly', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [2, 'year'], [
            ['interval' => null],
            [
                'interval' => 2,
                'interval_unit' => 'month',
            ],
        ]);

        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $this->giveDose($patient, $vaccine, 1, '2026-09-01');

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertSame(2, $status['next_dose_number']);
        $this->assertSame(Carbon::parse('2026-09-01')->addDays(60)->toDateString(), $status['next_dose_due_date']);
    }

    public function test_interval_can_count_from_the_first_or_the_previous_dose(): void
    {
        $this->travelTo('2026-12-01');
        $patient = $this->makePatient('2026-06-01');
        $expected = [
            'first' => ['2026-12-31', '2027-05-30', '2027-02-28'],
            'previous' => ['2026-12-31', '2027-06-29', '2027-04-09'],
        ];

        foreach ($expected as $start => [$secondDate, $thirdDate, $thirdDueDate]) {
            $vaccine = Vaccine::create(['name' => $start]);
            $this->addAgeRule($vaccine, [0, 'day'], [2, 'year'], [
                ['interval' => null, 'interval_unit' => null, 'interval_from' => 'previous'],
                ['interval' => 1, 'interval_unit' => 'month', 'interval_from' => 'previous'],
                ['interval' => 6, 'interval_unit' => 'month', 'interval_from' => $start],
            ]);
            $this->giveDose($patient, $vaccine, 1, '2026-09-01');
            $this->giveDose($patient, $vaccine, 2, '2026-10-11');

            $this->assertSame(
                ['2026-12-01', $secondDate, $thirdDate],
                app(VaccinationStatusService::class)->standardDates($patient, $vaccine),
            );
            $this->assertSame($thirdDueDate, $patient->nextDoseForVaccine($vaccine)['next_dose_due_date']);
        }
    }

    public function test_missing_interval_defaults_to_due_date_equal_to_last_dose(): void
    {
        $vaccine = Vaccine::create(['name' => 'NoInterval', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [2, 'year'], [
            ['interval' => null],
            ['interval' => null],
        ]);

        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $this->giveDose($patient, $vaccine, 1, '2026-09-01');

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertSame(2, $status['next_dose_number']);
        $this->assertSame('2026-09-01', $status['next_dose_due_date']);
    }

    public function test_doses_of_other_vaccines_are_ignored(): void
    {
        $vaccine = Vaccine::create(['name' => 'Penta', 'created_by' => null]);
        $other = Vaccine::create(['name' => 'MR', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [2, 'year'], [
            ['interval' => null],
            [
                'interval' => 30,
                'interval_unit' => 'day',
            ],
        ]);

        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $this->giveDose($patient, $other, 1, '2026-09-01');

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertSame(0, $status['doses_completed']);
        $this->assertSame(1, $status['next_dose_number']);
        $this->assertSame(now()->toDateString(), $status['next_dose_due_date']);
    }

    public function test_vaccinations_beyond_defined_dose_rules_are_capped(): void
    {
        $vaccine = Vaccine::create(['name' => 'Capped', 'created_by' => null]);
        $this->addAgeRule($vaccine, [0, 'day'], [2, 'year'], [
            ['interval' => null],
            [
                'interval' => 30,
                'interval_unit' => 'day',
            ],
        ]);

        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $this->giveDose($patient, $vaccine, 1, '2026-09-01');
        $this->giveDose($patient, $vaccine, 2, '2026-10-01');
        $this->giveDose($patient, $vaccine, 9, '2026-10-15');

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertSame(2, $status['doses_completed']);
        $this->assertSame(2, $status['total_doses']);
        $this->assertNull($status['next_dose_number']);
        $this->assertNull($status['next_dose_due_date']);
    }
}
