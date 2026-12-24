<?php

namespace Tests\Feature;

use App\Models\Consultation;
use App\Models\DiagnosticTest;
use App\Models\MedicationOrder;
use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\PatientAttachment;
use App\Models\PatientSurveillance;
use App\Models\PatientVaccination;
use App\Models\Prescription;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PatientRecordOwnershipTest extends TestCase
{
    use RefreshDatabase;

    private const SURVEILLANCE = [
        'systolic' => 120, 'diastolic' => 80, 'pulse' => 70, 'temperature' => 37, 'rr' => 16,
    ];

    private Patient $owner;

    private Patient $other;

    private Visit $visit;

    private Visit $otherVisit;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake();
        $this->actingAs(User::factory()->admin()->create());
        $this->owner = Patient::factory()->create();
        $this->other = Patient::factory()->create();
        $this->visit = $this->createVisit($this->owner);
        $this->otherVisit = $this->createVisit($this->other);
    }

    public function test_consultation_is_only_reachable_through_its_patient(): void
    {
        $consultation = $this->owner->consultations()->create([
            'visit_id' => $this->visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu',
        ]);
        $payload = ['chief_complaint' => 'Changed', 'diagnosis' => 'Changed'];
        $wrong = [$this->other, $consultation];

        $this->get(route('patients.consultations.show', $wrong))->assertNotFound();
        $this->get(route('patients.consultations.edit', $wrong))->assertNotFound();
        $this->put(route('patients.consultations.update', $wrong), $payload)->assertNotFound();
        $this->delete(route('patients.consultations.destroy', $wrong))->assertNotFound();
        $this->assertSame('Fever', Consultation::sole()->chief_complaint);

        $right = [$this->owner, $consultation];
        $this->get(route('patients.consultations.show', $right))->assertOk();
        $this->put(route('patients.consultations.update', $right), $payload)->assertRedirect();
        $this->assertSame('Changed', Consultation::sole()->chief_complaint);
        $this->delete(route('patients.consultations.destroy', $right))->assertRedirect();
        $this->assertSame(0, Consultation::count());
    }

    public function test_surveillance_is_only_reachable_through_its_patient(): void
    {
        $surveillance = $this->owner->surveillance()->create(self::SURVEILLANCE);
        $payload = [...self::SURVEILLANCE, 'pulse' => 99];
        $wrong = [$this->other, $surveillance];

        $this->put(route('patients.surveillance.update', $wrong), $payload)->assertNotFound();
        $this->delete(route('patients.surveillance.destroy', $wrong))->assertNotFound();
        $this->assertEquals(70, PatientSurveillance::sole()->pulse);

        $right = [$this->owner, $surveillance];
        $this->put(route('patients.surveillance.update', $right), $payload)->assertSessionHasNoErrors();
        $this->assertEquals(99, PatientSurveillance::sole()->pulse);
        $this->delete(route('patients.surveillance.destroy', $right))->assertRedirect();
        $this->assertSame(0, PatientSurveillance::count());
    }

    public function test_attachment_is_only_deleted_through_its_patient(): void
    {
        Storage::put('patient-attachments/scan.png', 'content');
        $attachment = $this->owner->attachments()->create([
            'file_name' => 'scan.png', 'file_path' => 'patient-attachments/scan.png',
            'file_type' => 'image/png', 'file_size' => 7,
        ]);

        $this->delete(route('patients.attachments.destroy', [$this->other, $attachment]))->assertNotFound();
        $this->assertSame(1, PatientAttachment::count());
        Storage::assertExists('patient-attachments/scan.png');

        $this->delete(route('patients.attachments.destroy', [$this->owner, $attachment]))->assertRedirect();
        $this->assertSame(0, PatientAttachment::count());
        Storage::assertMissing('patient-attachments/scan.png');
    }

    public function test_vaccination_is_only_reachable_through_its_patient(): void
    {
        $vaccine = Vaccine::create(['name' => 'Penta']);
        $vaccination = $this->owner->vaccinations()->create([
            'vaccine_id' => $vaccine->id, 'dose_number' => 1, 'administered_date' => '2026-01-01', 'notes' => 'Original',
        ]);
        $payload = [
            'vaccine_id' => $vaccine->id, 'dose_number' => 1, 'administered_date' => '2026-01-01', 'notes' => 'Changed',
        ];

        $this->put(route('patients.vaccinations.update', [$this->other, $vaccination]), $payload)->assertNotFound();
        $this->delete(route('patients.vaccinations.destroy', [$this->other, $vaccination]))->assertNotFound();
        $this->assertSame('Original', PatientVaccination::sole()->notes);

        $this->delete(route('patients.vaccinations.destroy', [$this->owner, $vaccination]))->assertRedirect();
        $this->assertSame(0, PatientVaccination::count());
    }

    public function test_vaccination_outcome_and_adverse_event_need_a_visit_of_the_patient(): void
    {
        $outcome = ['outcome' => 'deferred'];
        $event = ['reaction' => 'Rash', 'severity' => 'mild'];

        $this->post(route('vaccination.outcome.store', [$this->otherVisit, $this->owner]), $outcome)->assertNotFound();
        $this->post(route('vaccination.adverse-events.store', [$this->otherVisit, $this->owner]), $event)->assertNotFound();
        $this->assertDatabaseCount('vaccination_visit_outcomes', 0);
        $this->assertDatabaseCount('vaccination_adverse_events', 0);

        $this->post(route('vaccination.outcome.store', [$this->visit, $this->owner]), $outcome)->assertSessionHasNoErrors();
        $this->post(route('vaccination.adverse-events.store', [$this->visit, $this->owner]), $event)->assertSessionHasNoErrors();
        $this->assertDatabaseCount('vaccination_visit_outcomes', 1);
        $this->assertDatabaseCount('vaccination_adverse_events', 1);
    }

    /** @return array<string, array{string, string, string}> */
    public static function orderActions(): array
    {
        return [
            'stop' => ['stop', 'active', 'stopped'],
            'hold' => ['hold', 'active', 'on_hold'],
            'resume' => ['resume', 'on_hold', 'active'],
            'continue' => ['continue', 'completed', 'active'],
        ];
    }

    #[DataProvider('orderActions')]
    public function test_medication_order_action_needs_the_visit_of_the_order(string $action, string $from, string $to): void
    {
        $order = $this->createOrder($from);

        $this->post(route("visits.medications.{$action}", [$this->otherVisit, $order]))->assertNotFound();
        $this->assertSame($from, $order->fresh()->status);

        $this->post(route("visits.medications.{$action}", [$this->visit, $order]))->assertRedirect();
        $this->assertSame($to, $order->fresh()->status);
    }

    public function test_medication_order_is_only_updated_through_its_patient(): void
    {
        $order = $this->createOrder('active');

        $this->put(route('patients.medications.update', [$this->other, $order]), $this->orderPayload($this->otherVisit))
            ->assertNotFound();
        $this->assertSame($this->visit->id, $order->fresh()->visit_id);

        $this->put(route('patients.medications.update', [$this->owner, $order]), $this->orderPayload($this->visit))
            ->assertSessionHasNoErrors();
        $this->assertSame('tablet', $order->fresh()->unit);
    }

    public function test_prescription_is_only_updated_through_its_patient(): void
    {
        $prescription = Prescription::create(['visit_id' => $this->visit->id, 'notes' => 'Original']);

        $this->put(
            route('patients.prescriptions.update', [$this->other, $prescription]),
            $this->prescriptionPayload($this->otherVisit),
        )->assertNotFound();
        $this->assertSame('Original', $prescription->fresh()->notes);

        $this->put(
            route('patients.prescriptions.update', [$this->owner, $prescription]),
            $this->prescriptionPayload($this->visit),
        )->assertSessionHasNoErrors();
        $this->assertSame('Changed', $prescription->fresh()->notes);
    }

    /** @return array<string, array{string, string, string}> */
    public static function writesWithVisit(): array
    {
        return [
            'medication order' => ['patients.medications.store', 'visit_id', 'medication_orders'],
            'prescription' => ['patients.prescriptions.store', 'visit_id', 'prescriptions'],
            'dispensing' => ['patients.dispensings.store', 'visit_id', 'medicine_dispensings'],
            'surveillance' => ['patients.surveillance.store', 'visit_id', 'patient_surveillance'],
            'attachment' => ['patients.attachments.upload', 'visit_id', 'patient_attachments'],
            'external dose' => ['vaccination.external-doses.store', 'visit_id', 'patient_vaccinations'],
            'screening' => ['vaccination.screenings.store', 'visit_id', 'vaccination_screenings'],
            'vaccine package' => ['vaccination.packages.store', 'purchase_visit_id', 'patient_vaccine_packages'],
            'para clinic request' => ['para-clinic-requests.store', 'visit_id', 'para_clinic_requests'],
        ];
    }

    #[DataProvider('writesWithVisit')]
    public function test_write_rejects_a_visit_of_another_patient(string $routeName, string $field, string $table): void
    {
        $this->post(route($routeName, $this->owner), $this->payloadFor($routeName, $this->otherVisit))
            ->assertSessionHasErrors($field);
        $this->assertDatabaseCount($table, 0);

        $this->post(route($routeName, $this->owner), $this->payloadFor($routeName, $this->visit))
            ->assertSessionHasNoErrors();
        $this->assertDatabaseCount($table, 1);
    }

    /** @return array<string, mixed> */
    private function payloadFor(string $routeName, Visit $visit): array
    {
        return match ($routeName) {
            'patients.medications.store' => $this->orderPayload($visit),
            'patients.prescriptions.store' => $this->prescriptionPayload($visit),
            'patients.dispensings.store' => [
                'visit_id' => $visit->id,
                'items' => [['medicine_id' => Medicine::factory()->create()->id, 'quantity' => 1]],
            ],
            'patients.surveillance.store' => [...self::SURVEILLANCE, 'visit_id' => $visit->id],
            'patients.attachments.upload' => [
                'visit_id' => $visit->id, 'file' => UploadedFile::fake()->create('note.txt', 1),
            ],
            'vaccination.external-doses.store' => [
                'visit_id' => $visit->id, 'vaccine_id' => $this->createVaccine()->id,
                'dose_number' => 1, 'administered_date' => '2026-01-01',
            ],
            'vaccination.screenings.store' => [
                'visit_id' => $visit->id, 'vaccine_id' => $this->createVaccine()->id,
                'consent_given' => true, 'eligible' => true, 'outcome' => 'eligible',
            ],
            'vaccination.packages.store' => [
                'purchase_visit_id' => $visit->id,
                'vaccine_package_id' => VaccinePackage::create(['name' => 'Basic', 'price' => 10])->id,
            ],
            'para-clinic-requests.store' => [
                'patient_id' => $this->owner->id, 'visit_id' => $visit->id, 'request_date' => '01-01-2026 08:00',
                'tests' => [DiagnosticTest::firstOrCreate(['name' => 'Blood count'], ['price' => 5])->id],
            ],
        };
    }

    private function createVisit(Patient $patient): Visit
    {
        return $patient->visits()->create(['type' => 'OPD', 'status' => 'active']);
    }

    private function createVaccine(): Vaccine
    {
        $vaccine = Vaccine::create(['name' => fake()->unique()->word()]);
        $vaccine->ageRules()->create([
            'min_age' => 0, 'min_age_unit' => 'day', 'max_age' => 120, 'max_age_unit' => 'year',
            'dose_rules' => [['amount' => 1, 'amount_unit_id' => null]],
        ]);

        return $vaccine;
    }

    private function createOrder(string $status): MedicationOrder
    {
        return $this->visit->medicationOrders()->create([
            ...$this->orderPayload($this->visit), 'unit' => 'ml', 'status' => $status,
            'cycle_no' => 1, 'starts_at' => now(),
        ]);
    }

    /** @return array<string, mixed> */
    private function orderPayload(Visit $visit): array
    {
        return [
            'visit_id' => $visit->id,
            'medicine_id' => Medicine::factory()->create()->id,
            'route_id' => MedicationRoute::firstOrCreate(['name' => 'Oral'])->id,
            'dosage' => 1, 'unit' => 'tablet', 'interval' => 'BID', 'duration' => 3,
        ];
    }

    /** @return array<string, mixed> */
    private function prescriptionPayload(Visit $visit): array
    {
        return [
            'visit_id' => $visit->id,
            'notes' => 'Changed',
            'items' => [[
                'medicine_id' => Medicine::factory()->create()->id,
                'route_id' => MedicationRoute::firstOrCreate(['name' => 'Oral'])->id,
                'morning' => 1,
            ]],
        ];
    }
}
