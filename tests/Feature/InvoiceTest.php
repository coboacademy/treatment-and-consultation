<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Invoice;
use App\Models\InvoiceLine;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\User;
use App\Services\BillingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use RefreshDatabase;

    private User $receptionist;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->receptionist = User::factory()->create(['name' => 'Sokha'])->assignRole('Receptionist');
        $this->patient = Patient::factory()->create();
        $this->actingAs($this->receptionist);
    }

    public function test_invoice_copies_the_selected_charges_and_calculates_the_total(): void
    {
        $first = $this->createCharge(20, 'Consultation fee');
        $second = $this->createCharge(10.1, 'Blood count');
        $left = $this->createCharge(7);

        $this->invoice([$first, $second], ['discount' => 5.05, 'discount_reason' => 'Staff family', 'total' => 1])
            ->assertRedirect()
            ->assertSessionHas('success', 'Invoice INV-2026-00001 created successfully');

        $invoice = Invoice::sole();
        $this->assertSame(['25.05', '5.05', 'Staff family'], [$invoice->total, $invoice->discount, $invoice->discount_reason]);
        $this->assertSame([$first->id, $second->id], $invoice->lines()->pluck('charge_id')->all());

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.not_invoiced_total', 7)
            ->where('patientBilling.unpaid_balance', 25.05)
            ->has('patientBilling.charges', 1)
            ->where('patientBilling.charges.0.id', $left->id)
            ->where('patientBilling.invoices.0.status', 'Unpaid')
            ->where('patientBilling.invoices.0.subtotal', 30.1)
            ->where('patientBilling.invoices.0.created_by', 'Sokha')
            ->where('patientBilling.invoices.0.lines.0.description', 'Consultation fee'));
    }

    public function test_numbers_restart_each_year_by_the_clinic_date(): void
    {
        $this->travelTo('2026-12-31 16:59:00');
        $this->invoice([$this->createCharge(1)]);
        $this->invoice([$this->createCharge(1)]);

        $this->travelTo('2026-12-31 17:00:00');
        $this->invoice([$this->createCharge(1)]);

        $this->assertSame(
            ['INV-2026-00001', 'INV-2026-00002', 'INV-2027-00001'],
            Invoice::orderBy('id')->pluck('number')->all(),
        );
        $this->assertSame('2027-01-01', Invoice::latest('id')->first()->date->toDateString());
    }

    public function test_charge_is_invoiced_only_once(): void
    {
        $charge = $this->createCharge(20);
        $other = $this->createCharge(5);
        $this->invoice([$charge])->assertSessionHasNoErrors();

        $this->invoice([$charge, $other])->assertSessionHasErrors('charge_ids');

        $this->assertSame(1, Invoice::count());
        $this->assertNull($other->fresh()->invoice_id);
    }

    public function test_only_priced_charges_of_the_patient_can_be_invoiced(): void
    {
        $foreign = $this->createCharge(20, patient: Patient::factory()->create());
        $charge = $this->createCharge(5);

        $this->invoice([])->assertSessionHasErrors('charge_ids');
        $this->invoice([$charge, $foreign])->assertSessionHasErrors('charge_ids');
        $this->invoice([$charge, $this->createCharge(null)])->assertSessionHasErrors('charge_ids');

        $this->assertSame(0, Invoice::count());
        $this->assertSame(0, Charge::whereNotNull('invoice_id')->count());
    }

    /** @return array<string, array{array<string, mixed>, string}> */
    public static function invalidDiscounts(): array
    {
        return [
            'no reason' => [['discount' => 5], 'discount_reason'],
            'above subtotal' => [['discount' => 20.01, 'discount_reason' => 'Gift'], 'discount'],
            'negative' => [['discount' => -1, 'discount_reason' => 'Gift'], 'discount'],
            'part of a cent' => [['discount' => 1.005, 'discount_reason' => 'Gift'], 'discount'],
        ];
    }

    /** @param  array<string, mixed>  $discount */
    #[DataProvider('invalidDiscounts')]
    public function test_discount_is_validated(array $discount, string $field): void
    {
        $this->invoice([$this->createCharge(20)], $discount)->assertSessionHasErrors($field);

        $this->assertSame(0, Invoice::count());
    }

    public function test_fully_discounted_invoice_is_paid(): void
    {
        $this->invoice([$this->createCharge(20)], ['discount' => 20, 'discount_reason' => 'Charity']);

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.unpaid_balance', 0)
            ->where('patientBilling.invoices.0.status', 'Paid'));

        $this->pay(Invoice::sole(), 0.01)->assertSessionHasErrors('amount');
    }

    public function test_failed_invoice_changes_nothing_and_keeps_its_number_free(): void
    {
        $charge = $this->createCharge(20);
        $shouldFail = true;
        InvoiceLine::creating(function () use (&$shouldFail) {
            if ($shouldFail) {
                throw new RuntimeException('Line failed');
            }
        });

        $this->invoice([$charge])->assertServerError();
        $this->assertSame(0, Invoice::count());
        $this->assertNull($charge->fresh()->invoice_id);

        $shouldFail = false;
        $this->invoice([$charge])->assertSessionHasNoErrors();
        $this->assertSame('INV-2026-00001', Invoice::sole()->number);
    }

    public function test_changing_or_deleting_a_service_leaves_its_invoiced_charge_alone(): void
    {
        $visit = $this->patient->visits()->create(['type' => 'OPD', 'status' => 'active']);
        $consultation = $this->patient->consultations()->create([
            'visit_id' => $visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => 20,
        ]);
        $billing = app(BillingService::class);
        $billing->syncCharge($consultation);
        $this->invoice([Charge::sole()]);

        $consultation->update(['fee' => 50]);
        $billing->syncCharge($consultation, 20);
        $billing->removeCharge($consultation);

        $this->assertSame('20.00', Charge::sole()->amount);
    }

    public function test_payments_reduce_the_balance_until_the_invoice_is_paid(): void
    {
        $this->invoice([$this->createCharge(0.3)]);
        $invoice = Invoice::sole();

        $this->pay($invoice, 0.1, ['received_by' => 999])
            ->assertRedirect()
            ->assertSessionHas('success', 'Payment recorded successfully');
        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.today', '2026-12-24')
            ->where('patientBilling.unpaid_balance', 0.2)
            ->where('patientBilling.invoices.0.balance', 0.2)
            ->where('patientBilling.invoices.0.status', 'Partial')
            ->where('patientBilling.invoices.0.payments.0.method', 'bank_transfer')
            ->where('patientBilling.invoices.0.payments.0.received_by', 'Sokha'));

        $this->pay($invoice, 0.21)->assertSessionHasErrors('amount');
        $this->pay($invoice, 0.2)->assertSessionHasNoErrors();
        $this->pay($invoice, 0.01)->assertSessionHasErrors('amount');

        $this->assertSame(2, Payment::count());
        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.unpaid_balance', 0)
            ->where('patientBilling.invoices.0.status', 'Paid'));
    }

    /** @return array<string, array{array<string, mixed>, string}> */
    public static function invalidPayments(): array
    {
        return [
            'zero' => [['amount' => 0], 'amount'],
            'part of a cent' => [['amount' => 1.005], 'amount'],
            'unknown method' => [['method' => 'cheque'], 'method'],
            'future date' => [['date' => '2026-12-25'], 'date'],
            'missing date' => [['date' => null], 'date'],
        ];
    }

    /** @param  array<string, mixed>  $details */
    #[DataProvider('invalidPayments')]
    public function test_payment_is_validated(array $details, string $field): void
    {
        $this->invoice([$this->createCharge(20)]);

        $this->pay(Invoice::sole(), 5, $details)->assertSessionHasErrors($field);

        $this->assertSame(0, Payment::count());
    }

    public function test_payment_date_uses_the_clinic_day(): void
    {
        $this->invoice([$this->createCharge(20)]);
        $this->travelTo('2026-12-24 17:00:00');

        $this->pay(Invoice::sole(), 5, ['date' => '2026-12-25'])->assertSessionHasNoErrors();
    }

    public function test_invoice_must_belong_to_the_patient(): void
    {
        $this->invoice([$this->createCharge(20)]);
        $other = Patient::factory()->create();

        $this->post(route('patients.invoices.payments.store', [$other, Invoice::sole()]), [
            'amount' => 5, 'method' => 'cash', 'date' => '2026-12-24',
        ])->assertNotFound();

        $this->assertSame(0, Payment::count());
    }

    public function test_writing_requires_the_update_billing_permission(): void
    {
        $charge = $this->createCharge(20);
        $this->invoice([$charge]);
        $viewer = User::factory()->create()->givePermissionTo(['view_patient', 'view_billing']);

        $this->actingAs($viewer);
        $this->invoice([$this->createCharge(5)])->assertForbidden();
        $this->pay(Invoice::sole(), 5)->assertForbidden();

        auth()->logout();
        $this->invoice([$this->createCharge(5)])->assertRedirect(route('login'));
        $this->pay(Invoice::sole(), 5)->assertRedirect(route('login'));

        $this->assertSame([1, 0], [Invoice::count(), Payment::count()]);
    }

    /** @param  callable(Assert): Assert  $assert */
    private function assertBilling(callable $assert): void
    {
        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps('billing', $assert));
    }

    private function createCharge(?float $amount, string $description = 'Service', ?Patient $patient = null): Charge
    {
        return Charge::create([
            'patient_id' => ($patient ?? $this->patient)->id,
            'source_type' => 'consultation',
            'source_id' => 1000 + Charge::count(),
            'description' => $description,
            'amount' => $amount,
            'date' => '2026-12-24',
        ]);
    }

    /**
     * @param  list<Charge>  $charges
     * @param  array<string, mixed>  $details
     */
    private function invoice(array $charges, array $details = []): TestResponse
    {
        return $this->post(route('patients.invoices.store', $this->patient), [
            'charge_ids' => array_column($charges, 'id'), ...$details,
        ]);
    }

    /** @param  array<string, mixed>  $details */
    private function pay(Invoice $invoice, float $amount, array $details = []): TestResponse
    {
        return $this->post(route('patients.invoices.payments.store', [$this->patient, $invoice]), [
            'amount' => $amount, 'method' => 'bank_transfer', 'date' => '2026-12-24', ...$details,
        ]);
    }
}
