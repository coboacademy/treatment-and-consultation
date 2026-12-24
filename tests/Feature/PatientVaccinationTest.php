<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Services\Vaccination\VaccinationStatusService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PatientVaccinationTest extends TestCase
{
    use RefreshDatabase;

    private function makeVaccine(): Vaccine
    {
        $vaccine = Vaccine::create(['name' => 'Penta', 'created_by' => null]);
        $vaccine->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'max_age' => 2,
            'max_age_unit' => 'year',
            'dose_rules' => [
                ['interval' => null],
                [
                    'interval' => 30,
                    'interval_unit' => 'day',
                ],
            ],
        ]);

        return $vaccine;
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

    public function test_first_dose_is_due_today_when_patient_is_in_age_range(): void
    {
        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $vaccine = $this->makeVaccine();

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertTrue($status['eligible']);
        $this->assertSame(0, $status['doses_completed']);
        $this->assertSame(2, $status['total_doses']);
        $this->assertSame(1, $status['next_dose_number']);
        $this->assertSame(now()->toDateString(), $status['next_dose_due_date']);
    }

    public function test_standard_dates_start_on_the_clinic_date_after_midnight(): void
    {
        $this->travelTo('2026-12-24 17:00:00');
        $vaccine = $this->makeVaccine();
        $vaccine->ageRules()->update(['min_age' => 30, 'min_age_unit' => 'day']);
        $schedules = app(VaccinationStatusService::class);

        $this->assertSame(
            ['2026-12-25', '2027-01-24'],
            $schedules->standardDates($this->makePatient('2026-11-25'), $vaccine),
        );
        $this->assertSame([], $schedules->standardDates($this->makePatient('2026-11-26'), $vaccine));
    }

    public function test_patient_outside_age_range_is_not_eligible(): void
    {
        $patient = $this->makePatient(now()->subYears(5)->toDateString());
        $vaccine = $this->makeVaccine();

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertFalse($status['eligible']);
        $this->assertSame(0, $status['total_doses']);
        $this->assertNull($status['next_dose_number']);
        $this->assertNull($status['next_dose_due_date']);
    }

    public function test_second_dose_due_date_uses_interval_from_previous_dose(): void
    {
        $user = User::factory()->admin()->create();
        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $vaccine = $this->makeVaccine();

        $patient->vaccinations()->create([
            'vaccine_id' => $vaccine->id,
            'dose_number' => 1,
            'administered_date' => '2026-09-01',
            'administered_by' => $user->id,
        ]);

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertTrue($status['eligible']);
        $this->assertSame(1, $status['doses_completed']);
        $this->assertSame(2, $status['next_dose_number']);
        $this->assertSame(Carbon::parse('2026-09-01')->addDays(30)->toDateString(), $status['next_dose_due_date']);
    }

    public function test_all_doses_completed_has_no_next_dose(): void
    {
        $user = User::factory()->admin()->create();
        $patient = $this->makePatient(now()->subMonths(6)->toDateString());
        $vaccine = $this->makeVaccine();

        foreach ([1, 2] as $doseNumber) {
            $patient->vaccinations()->create([
                'vaccine_id' => $vaccine->id,
                'dose_number' => $doseNumber,
                'administered_date' => '2026-09-01',
                'administered_by' => $user->id,
            ]);
        }

        $status = $patient->nextDoseForVaccine($vaccine);

        $this->assertTrue($status['eligible']);
        $this->assertSame(2, $status['doses_completed']);
        $this->assertSame(2, $status['total_doses']);
        $this->assertNull($status['next_dose_number']);
        $this->assertNull($status['next_dose_due_date']);
    }
}
