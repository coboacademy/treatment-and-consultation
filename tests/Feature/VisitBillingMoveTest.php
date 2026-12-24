<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Consultation;
use App\Models\Invoice;
use App\Models\InvoiceLine;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\Visit;
use App\Services\BillingService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class VisitBillingMoveTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->actingAs($this->admin);
        $this->patient = Patient::factory()->create();
    }

    public function test_paid_visit_becomes_one_invoice_with_its_charges_and_one_payment(): void
    {
        $visit = $this->createVisit(paidAmount: 40, status: 'Partial', paymentDate: '2025-12-31 18:00:00');
        $consultation = $this->createConsultation($visit, 30);
        $this->createConsultation($visit, 0);
        $medicine = Medicine::factory()->create(['name' => 'Amoxicillin', 'strength' => '500mg', 'unit_price' => 1.5]);
        $visit->medicineDispensings()->create([
            'patient_id' => $this->patient->id, 'medicine_id' => $medicine->id, 'quantity' => 20, 'dispensed_at' => now(),
        ]);
        $medicine->delete();

        $this->migration()->up();

        $invoice = Invoice::sole();
        $this->assertSame(['INV-2026-00001', '2026-01-01', '60.00'], [$invoice->number, $invoice->date->toDateString(), $invoice->total]);
        $this->assertEqualsCanonicalizing(
            [['Consultation fee', '30.00'], ['Amoxicillin 500mg × 20', '30.00']],
            $invoice->lines->map(fn (InvoiceLine $line) => [$line->description, $line->amount])->all(),
        );
        $this->assertSame(2, Charge::where('invoice_id', $invoice->id)->count());
        $this->assertSame($invoice->number, $consultation->charge->invoice->number);

        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps('billing', fn (Assert $page) => $page
                ->where('patientBilling.unpaid_balance', 20)
                ->where('patientBilling.invoices.0.status', 'Partial')
                ->where('patientBilling.invoices.0.created_by', null)
                ->has('patientBilling.invoices.0.payments', 1)
                ->where('patientBilling.invoices.0.payments.0.amount', 40)
                ->where('patientBilling.invoices.0.payments.0.date', '2026-01-01')
                ->where('patientBilling.invoices.0.payments.0.method', null)
                ->where('patientBilling.invoices.0.payments.0.received_by', null)));
    }

    public function test_adjustment_line_covers_money_paid_above_the_charges(): void
    {
        $this->createConsultation($this->createVisit(paidAmount: 25.5), 20);
        $this->createVisit(paidAmount: 7);

        $this->migration()->up();

        $this->assertSame(
            [['Consultation fee', '20.00'], ['Earlier billing adjustment', '5.50'], ['Earlier billing adjustment', '7.00']],
            InvoiceLine::orderBy('id')->get()->map(fn (InvoiceLine $line) => [$line->description, $line->amount])->all(),
        );
        $this->assertSame(['25.50', '7.00'], Invoice::orderBy('id')->pluck('total')->all());
        $this->assertSame(0.0, $this->summary()['unpaid_balance']);
    }

    public function test_unpaid_visit_becomes_charges_that_are_not_invoiced(): void
    {
        $visit = $this->createVisit(paidAmount: 0, status: 'Unpaid');
        $this->createConsultation($visit, 20);
        $this->createConsultation($visit, 0);
        $request = $visit->paraClinicRequests()->create([
            'patient_id' => $this->patient->id, 'request_date' => '2026-11-02 08:00:00', 'fee' => 12, 'status' => 'pending',
        ]);
        $request->tests()->create(['test_name' => 'Blood count', 'test_category' => 'Blood', 'price' => 12]);
        $visit->paraClinicRequests()->create([
            'patient_id' => $this->patient->id, 'request_date' => '2026-11-02 08:00:00', 'fee' => 99, 'status' => 'pending',
        ])->delete();

        $this->migration()->up();

        $this->assertSame(0, Invoice::count());
        $this->assertSame(0, Payment::count());
        $this->assertEqualsCanonicalizing(['Consultation fee', 'Blood count'], Charge::pluck('description')->all());
        $this->assertSame(32.0, $this->summary()['not_invoiced_total']);
    }

    public function test_old_vaccination_package_and_outcome_fees_are_included(): void
    {
        $visit = $this->createVisit(paidAmount: 57);
        $this->createOldVaccinationFees($visit);

        $this->migration()->up();

        $this->assertSame('57.00', Invoice::sole()->total);
        $this->assertEqualsCanonicalizing(
            ['Penta, dose 1', 'Vaccine package: Child package', 'Vaccination visit fee'],
            InvoiceLine::pluck('description')->all(),
        );
        Charge::all()->each(fn (Charge $charge) => $this->assertNotNull($charge->source));
    }

    public function test_existing_charges_are_reused_and_never_invoiced_twice(): void
    {
        $visit = $this->createVisit(paidAmount: 50);
        $billing = app(BillingService::class);
        $open = $this->createConsultation($visit, 20);
        $invoiced = $this->createConsultation($visit, 30);
        $waived = $this->createConsultation($visit, 5);

        foreach ([$open, $invoiced, $waived] as $consultation) {
            $billing->syncCharge($consultation);
        }

        $existing = $billing->createInvoice($this->patient, $this->admin, [$invoiced->charge->id], 0, null);
        $billing->waiveCharge($waived->charge, $this->admin, 'Staff');

        $this->migration()->up();

        $moved = Invoice::whereNull('created_by')->sole();
        $this->assertSame(3, Charge::count());
        $this->assertSame(['INV-2026-00002', '50.00'], [$moved->number, $moved->total]);
        $this->assertSame([$open->charge->id, null], $moved->lines()->orderBy('id')->pluck('charge_id')->all());
        $this->assertSame($existing->id, $invoiced->charge->fresh()->invoice_id);
        $this->assertNull($waived->charge->fresh()->invoice_id);
    }

    public function test_total_paid_by_every_patient_is_the_same_after_the_move(): void
    {
        $patients = Patient::factory()->count(3)->create();

        foreach ($patients as $index => $patient) {
            foreach ([0, 10.1 * $index, 33.33] as $paidAmount) {
                $this->createConsultation($this->createVisit($paidAmount, patient: $patient), 20.2);
            }
        }

        $before = DB::table('visits')->groupBy('patient_id')->orderBy('patient_id')
            ->selectRaw('patient_id, round(sum(paid_amount), 2) as total')->pluck('total', 'patient_id')->all();

        $this->migration()->up();

        $after = Payment::join('invoices', 'invoices.id', '=', 'payments.invoice_id')
            ->groupBy('patient_id')->orderBy('patient_id')
            ->selectRaw('patient_id, round(sum(amount), 2) as total')->pluck('total', 'patient_id')->all();
        $this->assertCount(3, $after);
        $this->assertEquals($before, $after);
    }

    public function test_failed_move_changes_nothing(): void
    {
        $this->createConsultation($this->createVisit(paidAmount: 20), 20);
        $this->createConsultation($this->createVisit(paidAmount: 20), 20);
        DB::unprepared("CREATE TRIGGER fail_second_payment BEFORE INSERT ON payments WHEN (SELECT count(*) FROM payments) = 1 BEGIN SELECT RAISE(ABORT, 'stop'); END");

        try {
            $this->migration()->up();
            $this->fail('The move should have failed.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('stop', $exception->getMessage());
        }

        $this->assertSame([0, 0, 0, 0], [Charge::count(), Invoice::count(), InvoiceLine::count(), Payment::count()]);
        $this->assertDatabaseCount('invoice_sequences', 0);
    }

    public function test_move_can_be_rolled_back(): void
    {
        $visit = $this->createVisit(paidAmount: 60);
        $consultation = $this->createConsultation($visit, 20);
        app(BillingService::class)->syncCharge($consultation);
        $this->createOldVaccinationFees($visit);
        $this->createConsultation($this->createVisit(paidAmount: 0, status: 'Unpaid'), 9);

        $this->migration()->up();
        $this->migration()->down();

        $this->assertSame([$consultation->charge->id], Charge::pluck('id')->all());
        $this->assertNull($consultation->charge->fresh()->invoice_id);
        $this->assertSame([0, 0, 0], [Invoice::count(), InvoiceLine::count(), Payment::count()]);
        $this->assertEquals(60, DB::table('visits')->where('id', $visit->id)->value('paid_amount'));
    }

    public function test_rollback_stops_once_moved_billing_has_been_used(): void
    {
        $this->createConsultation($this->createVisit(paidAmount: 5, status: 'Partial'), 20);
        $this->migration()->up();
        app(BillingService::class)->recordPayment(Invoice::sole(), $this->admin, [
            'amount' => 15, 'method' => 'cash', 'date' => '2026-12-24',
        ]);

        try {
            $this->migration()->down();
            $this->fail('The rollback should have stopped.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('Restore a database backup', $exception->getMessage());
        }

        $this->assertSame(2, Payment::count());
    }

    private function migration(): Migration
    {
        return require database_path('migrations/2026_12_24_000011_move_visit_billing.php');
    }

    /** @return array<string, mixed> */
    private function summary(): array
    {
        return app(BillingService::class)->patientSummary($this->patient);
    }

    private function createVisit(float $paidAmount, string $status = 'Paid', string $paymentDate = '2026-11-01 03:00:00', ?Patient $patient = null): Visit
    {
        $visit = ($patient ?? $this->patient)->visits()->create(['type' => 'OPD', 'status' => 'closed']);
        DB::table('visits')->where('id', $visit->id)->update([
            'paid_amount' => $paidAmount,
            'payment_status' => $status,
            'payment_date' => $paidAmount > 0 ? $paymentDate : null,
        ]);

        return $visit;
    }

    private function createConsultation(Visit $visit, float $fee): Consultation
    {
        return $visit->consultations()->create([
            'patient_id' => $visit->patient_id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => $fee,
        ]);
    }

    private function createOldVaccinationFees(Visit $visit): void
    {
        DB::table('patient_vaccinations')->insert([
            'patient_id' => $visit->patient_id, 'visit_id' => $visit->id, 'dose_number' => 1,
            'vaccine_id' => Vaccine::create(['name' => 'Penta'])->id, 'administered_date' => '2026-11-01', 'fee' => 5,
        ]);
        DB::table('patient_vaccine_packages')->insert([
            'patient_id' => $visit->patient_id, 'purchase_visit_id' => $visit->id, 'amount_paid' => 50,
            'vaccine_package_id' => DB::table('vaccine_packages')->insertGetId(['name' => 'Child package', 'price' => 50]),
        ]);
        DB::table('vaccination_visit_outcomes')->insert([
            'patient_id' => $visit->patient_id, 'visit_id' => $visit->id, 'outcome' => 'deferred', 'fee' => 2,
        ]);
    }
}
