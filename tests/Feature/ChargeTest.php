<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Consultation;
use App\Models\DiagnosticTest;
use App\Models\Medicine;
use App\Models\MedicineDispensing;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class ChargeTest extends TestCase
{
    use RefreshDatabase;

    private Patient $patient;

    private Visit $visit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-23 20:00:00');
        $this->actingAs(User::factory()->admin()->create());
        $this->patient = Patient::factory()->create();
        $this->visit = $this->patient->visits()->create(['type' => 'OPD', 'status' => 'active']);
    }

    public function test_consultation_charge_follows_its_fee(): void
    {
        $consultation = $this->createConsultation(20);

        $this->assertCharge($consultation, 20, 'Consultation fee');
        $this->assertSame('2026-12-24', Charge::sole()->date->toDateString());

        $this->updateConsultation($consultation, 25);
        $this->assertCharge($consultation, 25, 'Consultation fee');

        $this->updateConsultation($consultation, 0);
        $this->assertSame(0, Charge::count());

        $this->updateConsultation($consultation, 15);
        $this->assertCharge($consultation, 15, 'Consultation fee');

        $this->delete(route('patients.consultations.destroy', [$this->patient, $consultation]))->assertRedirect();
        $this->assertSame(0, Charge::count());
    }

    public function test_free_services_create_no_charge(): void
    {
        $this->createConsultation(null);
        $this->createConsultation(0);
        $this->dispense(Medicine::factory()->withStock()->create(['unit_price' => 0]), 2);
        $this->createLabRequest([$this->createTest('Free test', 0)]);

        $this->assertSame(0, Charge::count());
    }

    public function test_dispensing_charge_keeps_the_price_of_that_day(): void
    {
        $medicine = Medicine::factory()->withStock()->create(['name' => 'Paracetamol', 'strength' => '500mg', 'dosage_form' => 'tablet', 'unit_price' => 1.25]);
        $dispensing = $this->dispense($medicine, 2.5);

        $medicine->update(['unit_price' => 9]);

        $this->assertCharge($dispensing, 3.13, 'Paracetamol 500mg (Tablet) × 2.5');

        $this->delete(route('patients.dispensings.destroy', [$this->patient, $dispensing]))->assertRedirect();
        $this->assertSame(0, Charge::count());
    }

    public function test_lab_request_is_one_charge_that_lists_its_tests(): void
    {
        $blood = $this->createTest('Blood count', 5);
        $urine = $this->createTest('Urine', 3);
        $request = $this->createLabRequest([$blood, $urine]);

        $this->assertCharge($request, 8, 'Blood count, Urine');
        $this->assertSame('2026-12-20', Charge::sole()->date->toDateString());

        $this->delete(route('para-clinic-requests.destroy', $request))->assertRedirect();
        $this->assertSame(0, Charge::count());
    }

    public function test_editing_a_lab_request_keeps_the_price_of_tests_already_on_it(): void
    {
        $blood = $this->createTest('Blood count', 5);
        $urine = $this->createTest('Urine', 3);
        $request = $this->createLabRequest([$blood]);
        $blood->update(['price' => 50]);

        $this->updateLabRequest($request, [$blood]);
        $this->assertCharge($request, 5, 'Blood count');

        $this->updateLabRequest($request, [$blood, $urine]);
        $this->assertCharge($request, 8, 'Blood count, Urine');

        $this->updateLabRequest($request, [$urine]);
        $this->assertCharge($request, 3, 'Urine');
    }

    public function test_editing_a_service_recorded_before_charges_creates_none(): void
    {
        $consultation = $this->patient->consultations()->create([
            'visit_id' => $this->visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => 20,
        ]);
        $test = $this->createTest('Blood count', 5);
        $request = $this->patient->paraClinicRequests()->create([
            'visit_id' => $this->visit->id, 'request_date' => '2026-01-01 08:00', 'status' => 'requested', 'fee' => 5,
        ]);

        $this->updateConsultation($consultation, 30);
        $this->updateLabRequest($request, [$test]);

        $this->assertSame(0, Charge::count());
    }

    public function test_service_is_not_saved_without_its_charge(): void
    {
        Charge::creating(fn () => throw new RuntimeException('Charge failed'));

        $this->createConsultationRequest(20)->assertServerError();
        $this->dispenseRequest(Medicine::factory()->withStock()->create(['unit_price' => 1]), 1)->assertServerError();
        $this->createLabRequestResponse([$this->createTest('Blood count', 5)])->assertServerError();

        $this->assertSame(0, Consultation::count());
        $this->assertSame(0, MedicineDispensing::count());
        $this->assertSame(0, ParaClinicRequest::count());
    }

    public function test_billing_section_lists_only_the_charges_of_the_patient(): void
    {
        $this->createConsultation(20);
        $this->dispense(Medicine::factory()->withStock()->create(['unit_price' => 1.5]), 3);
        $other = Patient::factory()->create();
        Charge::create([
            'patient_id' => $other->id, 'source_type' => 'consultation', 'source_id' => 999,
            'description' => 'Consultation fee', 'amount' => 70, 'date' => '2026-12-24',
        ]);

        $this->actingAs(User::factory()->create()->assignRole('Receptionist'))
            ->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->missing('patientBilling')
                ->loadDeferredProps('billing', fn (Assert $page) => $page
                    ->where('patientBilling.not_invoiced_total', 24.5)
                    ->has('patientBilling.charges', 2)
                    ->where('patientBilling.charges.1.source', 'consultation')
                    ->where('patientBilling.charges.1.visit_id', $this->visit->id)
                    ->where('patientBilling.charges.1.date', '2026-12-24')));
    }

    private function assertCharge(Consultation|MedicineDispensing|ParaClinicRequest $source, float $amount, string $description): void
    {
        $charge = Charge::sole();

        $this->assertTrue($charge->source->is($source));
        $this->assertEquals($amount, $charge->amount);
        $this->assertSame($description, $charge->description);
        $this->assertSame([$this->patient->id, $this->visit->id], [$charge->patient_id, $charge->visit_id]);
    }

    private function createConsultationRequest(?float $fee): TestResponse
    {
        return $this->post(route('patients.consultations.store', $this->patient), [
            'visit_id' => $this->visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => $fee,
        ]);
    }

    private function createConsultation(?float $fee): Consultation
    {
        $this->createConsultationRequest($fee)->assertSessionHasNoErrors();

        return Consultation::latest('id')->first();
    }

    private function updateConsultation(Consultation $consultation, ?float $fee): void
    {
        $this->put(route('patients.consultations.update', [$this->patient, $consultation]), [
            'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => $fee,
        ])->assertSessionHasNoErrors();
    }

    private function dispenseRequest(Medicine $medicine, float $quantity): TestResponse
    {
        return $this->post(route('patients.dispensings.store', $this->patient), [
            'visit_id' => $this->visit->id, 'items' => [['medicine_id' => $medicine->id, 'quantity' => $quantity]],
        ]);
    }

    private function dispense(Medicine $medicine, float $quantity): MedicineDispensing
    {
        $this->dispenseRequest($medicine, $quantity)->assertSessionHasNoErrors();

        return MedicineDispensing::latest('id')->first();
    }

    private function createTest(string $name, float $price): DiagnosticTest
    {
        return DiagnosticTest::create(['name' => $name, 'price' => $price]);
    }

    /**
     * @param  list<DiagnosticTest>  $tests
     * @return array<string, mixed>
     */
    private function labPayload(array $tests): array
    {
        return [
            'patient_id' => $this->patient->id, 'visit_id' => $this->visit->id,
            'request_date' => '20-12-2026 08:00', 'tests' => array_column($tests, 'id'),
        ];
    }

    /** @param  list<DiagnosticTest>  $tests */
    private function createLabRequestResponse(array $tests): TestResponse
    {
        return $this->post(route('para-clinic-requests.store'), $this->labPayload($tests));
    }

    /** @param  list<DiagnosticTest>  $tests */
    private function createLabRequest(array $tests): ParaClinicRequest
    {
        $this->createLabRequestResponse($tests)->assertSessionHasNoErrors();

        return ParaClinicRequest::latest('id')->first();
    }

    /** @param  list<DiagnosticTest>  $tests */
    private function updateLabRequest(ParaClinicRequest $request, array $tests): void
    {
        $this->put(route('para-clinic-requests.update', $request), $this->labPayload($tests))
            ->assertSessionHasNoErrors();
    }
}
