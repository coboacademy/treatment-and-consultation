<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Consultation;
use App\Models\DiagnosticTest;
use App\Models\Invoice;
use App\Models\Medicine;
use App\Models\MedicineDispensing;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\User;
use App\Models\Visit;
use App\Services\BillingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InvoicedServiceLockTest extends TestCase
{
    use RefreshDatabase;

    private const LOCK = 'This service is on invoice INV-2026-00001. Void the invoice first to change the price or delete the service.';

    private const LOCK_WITHOUT_BILLING = 'This service is invoiced. Its price cannot be changed and it cannot be deleted.';

    private User $admin;

    private Patient $patient;

    private Visit $visit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->actingAs($this->admin);
        $this->patient = Patient::factory()->create();
        $this->visit = $this->patient->visits()->create(['type' => 'OPD', 'status' => 'active']);
    }

    public function test_invoiced_consultation_locks_its_fee_and_deletion_until_the_invoice_is_void(): void
    {
        $consultation = $this->createConsultation();
        $invoice = $this->invoiceCharges();

        $this->updateConsultation($consultation, 25)->assertSessionHasErrors(['fee' => self::LOCK]);
        $this->updateConsultation($consultation, null)->assertSessionHasErrors('fee');
        $this->assertSame(['20.00', 'Flu'], [$consultation->fresh()->fee, $consultation->fresh()->diagnosis]);

        $this->updateConsultation($consultation, 20)->assertSessionHasNoErrors();
        $this->assertSame('Malaria', $consultation->fresh()->diagnosis);

        $this->deleteConsultation($consultation)->assertSessionHasErrors(['invoice' => self::LOCK]);
        $this->assertModelExists($consultation);

        $this->voidInvoice($invoice);
        $this->updateConsultation($consultation, 25)->assertSessionHasNoErrors();
        $this->assertSame('25.00', Charge::sole()->amount);
        $this->deleteConsultation($consultation)->assertSessionHasNoErrors();
        $this->assertModelMissing($consultation);
        $this->assertSame('20.00', $invoice->lines()->sole()->amount);
    }

    public function test_invoiced_lab_request_locks_its_tests_and_deletion_until_the_invoice_is_void(): void
    {
        $blood = $this->createTest('Blood count');
        $urine = $this->createTest('Urine');
        $request = $this->createLabRequest([$blood]);
        $invoice = $this->invoiceCharges();

        $this->updateLabRequest($request, [$urine])->assertSessionHasErrors(['tests' => self::LOCK]);
        $this->updateLabRequest($request, [$blood, $urine])->assertSessionHasErrors('tests');
        $this->assertSame(['Blood count'], $request->tests()->pluck('test_name')->all());
        $this->assertNull($request->fresh()->notes);

        $this->updateLabRequest($request, [$blood])->assertSessionHasNoErrors();
        $this->assertSame('Edited', $request->fresh()->notes);
        $this->patch(route('para-clinic-requests.update-status', $request), ['status' => 'completed'])
            ->assertSessionHasNoErrors();
        $this->assertSame('completed', $request->fresh()->status);

        $this->deleteLabRequest($request)->assertSessionHasErrors(['invoice' => self::LOCK]);
        $this->assertNotSoftDeleted($request);

        $this->voidInvoice($invoice);
        $this->updateLabRequest($request, [$blood, $urine])->assertSessionHasNoErrors();
        $this->assertSame('10.00', Charge::sole()->amount);
        $this->deleteLabRequest($request)->assertSessionHasNoErrors();
        $this->assertSoftDeleted($request);
        $this->assertSame(0, Charge::count());
    }

    public function test_invoiced_lab_request_keeps_a_test_that_left_the_catalogue(): void
    {
        $blood = $this->createTest('Blood count');
        $request = $this->createLabRequest([$blood]);
        $this->invoiceCharges();
        $blood->delete();

        $this->updateLabRequest($request)->assertSessionHasNoErrors();

        $this->assertSame('Edited', $request->fresh()->notes);
        $this->assertSame(['Blood count'], $request->tests()->pluck('test_name')->all());
        $this->assertEquals(5, $request->fresh()->fee);
    }

    public function test_invoiced_dispensing_cannot_be_deleted_until_the_invoice_is_void(): void
    {
        $dispensing = $this->createDispensing();
        $invoice = $this->invoiceCharges();
        $url = route('patients.dispensings.destroy', [$this->patient, $dispensing]);

        $this->delete($url)->assertSessionHasErrors(['invoice' => self::LOCK]);
        $this->assertModelExists($dispensing);

        $this->voidInvoice($invoice);
        $this->delete($url)->assertSessionHasNoErrors();
        $this->assertModelMissing($dispensing);
    }

    public function test_lock_names_the_invoice_only_to_users_who_can_view_billing(): void
    {
        $consultation = $this->createConsultation();
        $request = $this->createLabRequest([$this->createTest('Blood count')]);
        $this->createDispensing();
        $clinician = User::factory()->create()->givePermissionTo([
            'view_patient', 'view_visit', 'view_consultation', 'update_consultation',
            'view_dispensing', 'view_para_clinic_request',
        ]);

        $this->assertLocks(null);
        $invoice = $this->invoiceCharges();
        $this->assertLocks(self::LOCK);

        $this->actingAs($clinician);
        $this->assertLocks(self::LOCK_WITHOUT_BILLING);
        $this->get(route('patients.consultations.edit', [$this->patient, $consultation]))
            ->assertInertia(fn (Assert $page) => $page->where('consultation.invoice_lock', self::LOCK_WITHOUT_BILLING));
        $this->getJson(route('para-clinic-requests.show', $request))
            ->assertJsonPath('invoice_lock', self::LOCK_WITHOUT_BILLING);
        $this->updateConsultation($consultation, 25)->assertSessionHasErrors(['fee' => self::LOCK_WITHOUT_BILLING]);

        $this->voidInvoice($invoice);
        $this->assertLocks(null);
    }

    private function assertLocks(?string $lock): void
    {
        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $page) => $page
                ->where('consultations.data.0.invoice_lock', $lock)
                ->where('paraClinicRequests.data.0.invoice_lock', $lock)
                ->where('dispensings.data.0.invoice_lock', $lock)));
    }

    private function invoiceCharges(): Invoice
    {
        return app(BillingService::class)
            ->createInvoice($this->patient, $this->admin, Charge::pluck('id')->all(), 0, null);
    }

    private function voidInvoice(Invoice $invoice): void
    {
        app(BillingService::class)->voidInvoice($invoice, $this->admin, 'Mistake');
    }

    private function createConsultation(): Consultation
    {
        $this->post(route('patients.consultations.store', $this->patient), [
            'visit_id' => $this->visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => 20,
        ])->assertSessionHasNoErrors();

        return Consultation::sole();
    }

    private function updateConsultation(Consultation $consultation, ?float $fee): TestResponse
    {
        return $this->put(route('patients.consultations.update', [$this->patient, $consultation]), [
            'chief_complaint' => 'Fever', 'diagnosis' => 'Malaria', 'fee' => $fee,
        ]);
    }

    private function deleteConsultation(Consultation $consultation): TestResponse
    {
        return $this->delete(route('patients.consultations.destroy', [$this->patient, $consultation]));
    }

    private function createDispensing(): MedicineDispensing
    {
        $medicine = Medicine::factory()->withStock()->create(['unit_price' => 2]);
        $this->post(route('patients.dispensings.store', $this->patient), [
            'visit_id' => $this->visit->id, 'items' => [['medicine_id' => $medicine->id, 'quantity' => 3]],
        ])->assertSessionHasNoErrors();

        return MedicineDispensing::sole();
    }

    private function createTest(string $name): DiagnosticTest
    {
        return DiagnosticTest::create(['name' => $name, 'price' => 5]);
    }

    /** @param  list<DiagnosticTest>  $tests */
    private function createLabRequest(array $tests): ParaClinicRequest
    {
        $this->post(route('para-clinic-requests.store'), [
            'patient_id' => $this->patient->id, 'visit_id' => $this->visit->id, 'status' => 'requested',
            'request_date' => '20-12-2026 08:00', 'tests' => array_column($tests, 'id'),
        ])->assertSessionHasNoErrors();

        return ParaClinicRequest::sole();
    }

    /** @param  list<DiagnosticTest>|null  $tests */
    private function updateLabRequest(ParaClinicRequest $request, ?array $tests = null): TestResponse
    {
        return $this->put(route('para-clinic-requests.update', $request), [
            'patient_id' => $this->patient->id, 'visit_id' => $this->visit->id,
            'request_date' => '20-12-2026 08:00', 'notes' => 'Edited',
            ...($tests === null ? [] : ['tests' => array_column($tests, 'id')]),
        ]);
    }

    private function deleteLabRequest(ParaClinicRequest $request): TestResponse
    {
        return $this->delete(route('para-clinic-requests.destroy', $request));
    }
}
