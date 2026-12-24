<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineLot;
use App\Models\VaccinePackage;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class VaccinationWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Unit $unit;

    private Patient $patient;

    private Vaccine $vaccine;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
        $this->unit = Unit::create(['name' => 'ml']);
        $this->patient = Patient::create([
            'khmer_first_name' => 'សុខ',
            'khmer_last_name' => 'ចាន់',
            'date_of_birth' => now()->subMonths(6)->toDateString(),
            'phone_number' => '0123456789',
            'gender' => 'male',
        ]);
        $this->vaccine = Vaccine::create(['name' => 'Penta', 'created_by' => null]);
        $this->vaccine->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'max_age' => 2,
            'max_age_unit' => 'year',
            'dose_rules' => [
                ['amount' => 1, 'amount_unit_id' => $this->unit->id],
                [
                    'amount' => 1,
                    'amount_unit_id' => $this->unit->id,
                    'interval_from_previous_dose' => 30,
                    'interval_from_previous_dose_unit' => 'day',
                ],
            ],
        ]);
    }

    private function startVisit(): Visit
    {
        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/visit")
            ->assertSessionHasNoErrors();

        return $this->patient->visits()->where('status', 'active')->sole();
    }

    private function makeLot(int $quantity = 10): VaccineLot
    {
        return VaccineLot::create([
            'vaccine_id' => $this->vaccine->id,
            'lot_number' => 'LOT-001',
            'expiry_date' => now()->addYear()->toDateString(),
            'received_quantity' => $quantity,
            'used_quantity' => 0,
            'is_active' => true,
            'created_by' => $this->user->id,
        ]);
    }

    private function recordScreening(Visit $visit): int
    {
        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/screening", [
                'vaccine_id' => $this->vaccine->id,
                'visit_id' => $visit->id,
                'responses' => ['fever' => false],
                'consent_given' => true,
                'eligible' => true,
                'outcome' => 'eligible',
                'reason' => null,
            ])
            ->assertSessionHasNoErrors();

        return $this->patient->vaccinationScreenings()->latest('id')->sole()->id;
    }

    public function test_clinic_dose_workflow_creates_series_record_and_appointment(): void
    {
        $visit = $this->startVisit();
        $lot = $this->makeLot();

        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/series", [
                'vaccine_id' => $this->vaccine->id,
            ])
            ->assertSessionHasNoErrors();

        $series = $this->patient->vaccinationSeries()->sole();
        $this->assertSame('active', $series->status);

        $screeningId = $this->recordScreening($visit);

        $this->actingAs($this->user)
            ->post("/vaccination/visits/{$visit->id}/patients/{$this->patient->id}/doses", [
                'vaccine_id' => $this->vaccine->id,
                'series_id' => $series->id,
                'screening_id' => $screeningId,
                'vaccine_lot_id' => $lot->id,
                'dose_number' => 1,
                'administered_date' => now()->toDateString(),
                'fee' => 5,
                'use_package' => false,
                'notes' => null,
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('patient_vaccinations', [
            'patient_id' => $this->patient->id,
            'vaccine_id' => $this->vaccine->id,
            'series_id' => $series->id,
            'screening_id' => $screeningId,
            'vaccine_lot_id' => $lot->id,
            'dose_number' => 1,
            'source' => 'clinic',
            'fee' => 5,
        ]);
        $this->assertSame(9, $lot->refresh()->remaining_quantity);
        $this->assertDatabaseHas('appointments', [
            'patient_id' => $this->patient->id,
            'type' => 'vaccination',
            'status' => 'scheduled',
        ]);
    }

    public function test_dose_requires_eligible_screening_with_consent(): void
    {
        $visit = $this->startVisit();
        $lot = $this->makeLot();
        $series = $this->patient->vaccinationSeries()->create([
            'vaccine_id' => $this->vaccine->id,
            'status' => 'active',
            'started_at' => now(),
            'created_by' => $this->user->id,
        ]);

        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/screening", [
                'vaccine_id' => $this->vaccine->id,
                'visit_id' => $visit->id,
                'responses' => ['fever' => true],
                'consent_given' => false,
                'eligible' => false,
                'outcome' => 'deferred',
            ]);
        $screeningId = $this->patient->vaccinationScreenings()->latest('id')->sole()->id;

        $this->actingAs($this->user)
            ->post("/vaccination/visits/{$visit->id}/patients/{$this->patient->id}/doses", [
                'vaccine_id' => $this->vaccine->id,
                'series_id' => $series->id,
                'screening_id' => $screeningId,
                'vaccine_lot_id' => $lot->id,
                'dose_number' => 1,
                'administered_date' => now()->toDateString(),
                'fee' => 5,
                'use_package' => false,
            ])
            ->assertSessionHasErrors('screening_id');

        $this->assertSame(10, $lot->refresh()->remaining_quantity);
        $this->assertDatabaseCount('patient_vaccinations', 0);
    }

    public function test_package_dose_is_covered_and_redeemed(): void
    {
        $visit = $this->startVisit();
        $lot = $this->makeLot();
        $package = VaccinePackage::create([
            'name' => 'Child Package',
            'price' => 50,
            'validity_days' => 365,
            'is_active' => true,
            'created_by' => $this->user->id,
        ]);
        $package->items()->create([
            'vaccine_id' => $this->vaccine->id,
            'doses' => 2,
        ]);

        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/packages", [
                'vaccine_package_id' => $package->id,
                'purchase_visit_id' => $visit->id,
                'amount_paid' => 50,
            ])
            ->assertSessionHasNoErrors();

        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/series", [
                'vaccine_id' => $this->vaccine->id,
            ]);
        $series = $this->patient->vaccinationSeries()->sole();
        $screeningId = $this->recordScreening($visit);

        $this->actingAs($this->user)
            ->post("/vaccination/visits/{$visit->id}/patients/{$this->patient->id}/doses", [
                'vaccine_id' => $this->vaccine->id,
                'series_id' => $series->id,
                'screening_id' => $screeningId,
                'vaccine_lot_id' => $lot->id,
                'dose_number' => 1,
                'administered_date' => now()->toDateString(),
                'fee' => 20,
                'use_package' => true,
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('patient_vaccinations', [
            'patient_id' => $this->patient->id,
            'dose_number' => 1,
            'fee' => 0,
            'covered_by_package' => true,
        ]);
        $this->assertDatabaseHas('patient_vaccine_package_items', [
            'vaccine_id' => $this->vaccine->id,
            'doses_total' => 2,
            'doses_used' => 1,
        ]);
        $this->assertDatabaseCount('vaccination_package_redemptions', 1);
    }

    public function test_external_dose_is_recorded_without_consuming_lot(): void
    {
        $this->makeLot();

        $this->actingAs($this->user)
            ->post("/vaccination/patients/{$this->patient->id}/external-dose", [
                'vaccine_id' => $this->vaccine->id,
                'dose_number' => 1,
                'administered_date' => now()->subMonth()->toDateString(),
                'source_facility' => 'Health Center A',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('patient_vaccinations', [
            'patient_id' => $this->patient->id,
            'vaccine_id' => $this->vaccine->id,
            'dose_number' => 1,
            'source' => 'external',
            'source_facility' => 'Health Center A',
            'fee' => 0,
        ]);
        $this->assertSame(0, VaccineLot::sole()->used_quantity);
    }

    public function test_visit_outcome_and_adverse_event_are_recorded(): void
    {
        $visit = $this->startVisit();

        $this->actingAs($this->user)
            ->post("/vaccination/visits/{$visit->id}/patients/{$this->patient->id}/outcome", [
                'outcome' => 'deferred',
                'fee' => 2,
                'reason' => 'Fever',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('vaccination_visit_outcomes', [
            'visit_id' => $visit->id,
            'patient_id' => $this->patient->id,
            'outcome' => 'deferred',
            'fee' => 2,
        ]);

        $this->actingAs($this->user)
            ->post("/vaccination/visits/{$visit->id}/patients/{$this->patient->id}/adverse-events", [
                'reaction' => 'Rash',
                'severity' => 'mild',
                'reported' => true,
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('vaccination_adverse_events', [
            'patient_id' => $this->patient->id,
            'visit_id' => $visit->id,
            'reaction' => 'Rash',
            'reported' => true,
        ]);
    }

    public function test_administered_date_limit_follows_the_clinic_day(): void
    {
        $visit = $this->startVisit();
        $this->travelTo(Carbon::parse('2026-12-23 03:00', 'Asia/Phnom_Penh'));
        $this->actingAs($this->user);

        $requests = [
            ['post', route('vaccination.external-doses.store', $this->patient), 'administered_date', ['23-12-2026', '24-12-2026']],
            ['post', route('vaccination.doses.store', [$visit, $this->patient]), 'administered_date', ['23-12-2026', '24-12-2026']],
            ['patch', route('patients.vaccine-courses.update', [$this->patient, 1]), 'administered', ['2026-12-23', '2026-12-24']],
        ];

        foreach ($requests as [$method, $url, $field, [$today, $tomorrow]]) {
            $this->{$method}($url, ['action' => 'record', $field => $today])
                ->assertSessionHasErrors()
                ->assertSessionDoesntHaveErrors($field);

            $this->{$method}($url, ['action' => 'record', $field => $tomorrow])
                ->assertSessionHasErrors($field);
        }
    }

    public function test_vaccination_pages_render(): void
    {
        $this->makeLot();

        $this->actingAs($this->user)
            ->get('/vaccination')
            ->assertOk();

        $this->actingAs($this->user)
            ->get("/vaccination/patients/{$this->patient->id}")
            ->assertOk();

        $this->actingAs($this->user)
            ->get('/vaccination/inventory')
            ->assertOk();

        $this->actingAs($this->user)
            ->get('/settings/vaccine-packages')
            ->assertOk();
    }
}
