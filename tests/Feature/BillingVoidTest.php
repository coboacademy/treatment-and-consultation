<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Invoice;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\Role;
use App\Models\User;
use App\Services\BillingService;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class BillingVoidTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->manager = User::factory()->create(['name' => 'Dara'])
            ->givePermissionTo(['view_patient', 'view_billing', 'update_billing', 'void_billing']);
        $this->patient = Patient::factory()->create();
        $this->actingAs($this->manager);
    }

    public function test_voiding_a_payment_restores_the_balance_and_keeps_the_record(): void
    {
        $invoice = $this->createInvoice([$this->createCharge(20)]);
        $first = $this->pay($invoice, 5);
        $second = $this->pay($invoice, 15);

        $this->voidPayment($invoice, $second, 'Refunded')
            ->assertRedirect()
            ->assertSessionHas('success', 'Payment voided successfully');

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.unpaid_balance', 15)
            ->where('patientBilling.invoices.0.status', 'Partial')
            ->where('patientBilling.invoices.0.balance', 15)
            ->where('patientBilling.invoices.0.payments.0.voided', null)
            ->where('patientBilling.invoices.0.payments.1.amount', 15)
            ->where('patientBilling.invoices.0.payments.1.voided', [
                'by' => 'Dara', 'at' => '2026-12-24T05:00:00.000000Z', 'reason' => 'Refunded',
            ]));

        $this->voidPayment($invoice, $first, 'Refunded')->assertSessionHasNoErrors();
        $this->assertBilling(fn (Assert $page) => $page->where('patientBilling.invoices.0.status', 'Unpaid'));
    }

    public function test_invoice_with_active_payments_cannot_be_voided(): void
    {
        $charge = $this->createCharge(20);
        $invoice = $this->createInvoice([$charge]);
        $payment = $this->pay($invoice, 5);

        $this->voidInvoice($invoice)->assertSessionHasErrors('reason');
        $this->assertNull($invoice->fresh()->voided_at);
        $this->assertSame($invoice->id, $charge->fresh()->invoice_id);

        $this->voidPayment($invoice, $payment);
        $this->voidInvoice($invoice)->assertSessionHasNoErrors();
        $this->assertNotNull($invoice->fresh()->voided_at);
    }

    public function test_voided_invoice_stays_on_record_and_frees_its_charges(): void
    {
        $charge = $this->createCharge(20);
        $invoice = $this->createInvoice([$charge]);

        $this->voidInvoice($invoice, 'Wrong patient')
            ->assertRedirect()
            ->assertSessionHas('success', 'Invoice INV-2026-00001 voided successfully');

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.unpaid_balance', 0)
            ->where('patientBilling.not_invoiced_total', 20)
            ->where('patientBilling.charges.0.id', $charge->id)
            ->where('patientBilling.invoices.0.number', 'INV-2026-00001')
            ->where('patientBilling.invoices.0.status', 'Void')
            ->where('patientBilling.invoices.0.total', 20)
            ->where('patientBilling.invoices.0.balance', 0)
            ->has('patientBilling.invoices.0.lines', 1)
            ->where('patientBilling.invoices.0.voided.by', 'Dara')
            ->where('patientBilling.invoices.0.voided.reason', 'Wrong patient'));

        $this->post(route('patients.invoices.payments.store', [$this->patient, $invoice]), [
            'amount' => 5, 'method' => 'cash', 'date' => '2026-12-24',
        ])->assertSessionHasErrors('amount');
        $this->assertSame(0, Payment::count());

        $next = $this->createInvoice([$charge]);
        $this->assertSame('INV-2026-00002', $next->number);
        $this->assertSame('20.00', $next->total);
    }

    public function test_nothing_is_voided_twice(): void
    {
        $charge = $this->createCharge(20);
        $invoice = $this->createInvoice([$charge]);
        $payment = $this->pay($invoice, 5);

        $this->voidPayment($invoice, $payment, 'First');
        $this->voidPayment($invoice, $payment, 'Second')->assertSessionHasErrors('reason');
        $this->assertSame('First', $payment->fresh()->void_reason);

        $this->voidInvoice($invoice, 'First');
        $next = $this->createInvoice([$charge]);
        $this->voidInvoice($invoice, 'Second')->assertSessionHasErrors('reason');

        $this->assertSame('First', $invoice->fresh()->void_reason);
        $this->assertSame($next->id, $charge->fresh()->invoice_id);
    }

    public function test_waived_charge_is_kept_apart_until_it_is_brought_back(): void
    {
        $charge = $this->createCharge(20);
        $this->createCharge(5);

        $this->waive($charge, 'Given at another clinic')
            ->assertRedirect()
            ->assertSessionHas('success', 'Charge waived successfully');

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.not_invoiced_total', 5)
            ->has('patientBilling.charges', 1)
            ->has('patientBilling.waived_charges', 1)
            ->where('patientBilling.waived_charges.0.id', $charge->id)
            ->where('patientBilling.waived_charges.0.amount', 20)
            ->where('patientBilling.waived_charges.0.waived', [
                'by' => 'Dara', 'at' => '2026-12-24T05:00:00.000000Z', 'reason' => 'Given at another clinic',
            ]));
        $this->post(route('patients.invoices.store', $this->patient), ['charge_ids' => [$charge->id]])
            ->assertSessionHasErrors('charge_ids');
        $this->waive($charge, 'Again')->assertSessionHasErrors('reason');

        $this->delete(route('patients.charges.waiver.destroy', [$this->patient, $charge]))->assertRedirect();

        $this->assertBilling(fn (Assert $page) => $page
            ->where('patientBilling.not_invoiced_total', 25)
            ->has('patientBilling.waived_charges', 0));
        $this->assertNull($charge->fresh()->waive_reason);
    }

    public function test_charge_with_a_missing_price_can_be_waived(): void
    {
        $charge = $this->createCharge(null);

        $this->waive($charge)->assertSessionHasNoErrors();

        $this->assertNotNull($charge->fresh()->waived_at);
    }

    public function test_invoiced_charge_cannot_be_waived(): void
    {
        $charge = $this->createCharge(20);
        $this->createInvoice([$charge]);

        $this->waive($charge)->assertSessionHasErrors('reason');

        $this->assertNull($charge->fresh()->waived_at);
    }

    /** @return array<string, array{?string}> */
    public static function invalidReasons(): array
    {
        return ['missing' => [null], 'blank' => ['  '], 'too long' => [str_repeat('a', 256)]];
    }

    #[DataProvider('invalidReasons')]
    public function test_a_reason_is_required(?string $reason): void
    {
        $charge = $this->createCharge(5);
        $invoice = $this->createInvoice([$this->createCharge(20)]);
        $payment = $this->pay($invoice, 5);

        $this->voidPayment($invoice, $payment, $reason)->assertSessionHasErrors('reason');
        $this->voidInvoice($invoice, $reason)->assertSessionHasErrors('reason');
        $this->waive($charge, $reason)->assertSessionHasErrors('reason');

        $this->assertNothingChanged($charge, $invoice, $payment);
    }

    public function test_records_must_belong_to_the_patient_and_invoice(): void
    {
        $charge = $this->createCharge(5);
        $invoice = $this->createInvoice([$this->createCharge(20)]);
        $payment = $this->pay($invoice, 5);
        $otherInvoice = $this->createInvoice([$this->createCharge(10)]);
        $patient = $this->patient;

        $this->voidPayment($otherInvoice, $payment)->assertNotFound();

        $this->patient = Patient::factory()->create();
        $this->voidPayment($invoice, $payment)->assertNotFound();
        $this->voidInvoice($invoice)->assertNotFound();
        $this->waive($charge)->assertNotFound();
        $this->delete(route('patients.charges.waiver.destroy', [$this->patient, $charge]))->assertNotFound();

        $this->patient = $patient;
        $this->assertNothingChanged($charge, $invoice, $payment);
    }

    public function test_voiding_and_waiving_require_the_void_billing_permission(): void
    {
        $charge = $this->createCharge(5);
        $waived = $this->createCharge(7);
        $this->waive($waived);
        $invoice = $this->createInvoice([$this->createCharge(20)]);
        $payment = $this->pay($invoice, 5);
        $undoUrl = route('patients.charges.waiver.destroy', [$this->patient, $waived]);

        $this->actingAs(User::factory()->create()->assignRole('Receptionist'));
        $this->voidPayment($invoice, $payment)->assertForbidden();
        $this->voidInvoice($invoice)->assertForbidden();
        $this->waive($charge)->assertForbidden();
        $this->delete($undoUrl)->assertForbidden();

        auth()->logout();
        $this->voidPayment($invoice, $payment)->assertRedirect(route('login'));
        $this->voidInvoice($invoice)->assertRedirect(route('login'));
        $this->waive($charge)->assertRedirect(route('login'));
        $this->delete($undoUrl)->assertRedirect(route('login'));

        $this->assertNothingChanged($charge, $invoice, $payment);
        $this->assertNotNull($waived->fresh()->waived_at);
    }

    public function test_permission_starts_with_admin_only_and_is_added_to_a_live_database(): void
    {
        $this->assertSame([], Role::query()
            ->whereHas('permissions', fn ($query) => $query->where('name', 'void_billing'))
            ->pluck('name')->all());
        $this->assertTrue(User::factory()->admin()->create()->can('void_billing'));

        $migration = require database_path('migrations/2026_12_24_000009_add_void_billing_permission.php');
        $migration->down();
        $this->assertFalse(Permission::where('name', 'void_billing')->exists());

        $migration->up();
        $this->assertTrue(Permission::where('name', 'void_billing')->exists());

        $this->seed(RoleSeeder::class);
        $this->assertSame(1, Permission::where('name', 'void_billing')->count());
    }

    private function assertNothingChanged(Charge $charge, Invoice $invoice, Payment $payment): void
    {
        $this->assertNull($charge->fresh()->waived_at);
        $this->assertNull($invoice->fresh()->voided_at);
        $this->assertNull($payment->fresh()->voided_at);
    }

    /** @param  callable(Assert): Assert  $assert */
    private function assertBilling(callable $assert): void
    {
        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps('billing', $assert));
    }

    private function createCharge(?float $amount): Charge
    {
        return Charge::create([
            'patient_id' => $this->patient->id,
            'source_type' => 'consultation',
            'source_id' => 1000 + Charge::count(),
            'description' => 'Service',
            'amount' => $amount,
            'date' => '2026-12-24',
        ]);
    }

    /** @param  list<Charge>  $charges */
    private function createInvoice(array $charges): Invoice
    {
        return app(BillingService::class)
            ->createInvoice($this->patient, $this->manager, array_column($charges, 'id'), 0, null);
    }

    private function pay(Invoice $invoice, float $amount): Payment
    {
        return app(BillingService::class)
            ->recordPayment($invoice, $this->manager, ['amount' => $amount, 'method' => 'cash', 'date' => '2026-12-24']);
    }

    private function voidInvoice(Invoice $invoice, ?string $reason = 'Mistake'): TestResponse
    {
        return $this->patch(route('patients.invoices.void', [$this->patient, $invoice]), ['reason' => $reason]);
    }

    private function voidPayment(Invoice $invoice, Payment $payment, ?string $reason = 'Mistake'): TestResponse
    {
        return $this->patch(
            route('patients.invoices.payments.void', [$this->patient, $invoice, $payment]),
            ['reason' => $reason],
        );
    }

    private function waive(Charge $charge, ?string $reason = 'Mistake'): TestResponse
    {
        return $this->post(route('patients.charges.waiver.store', [$this->patient, $charge]), ['reason' => $reason]);
    }
}
