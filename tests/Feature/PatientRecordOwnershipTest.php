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
use App\Models\Prescription;
use App\Models\User;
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
                'items' => [['medicine_id' => Medicine::factory()->withStock()->create()->id, 'quantity' => 1]],
            ],
            'patients.surveillance.store' => [...self::SURVEILLANCE, 'visit_id' => $visit->id],
            'patients.attachments.upload' => [
                'visit_id' => $visit->id, 'file' => UploadedFile::fake()->create('note.txt', 1),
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
