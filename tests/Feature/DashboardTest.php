<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Invoice;
use App\Models\MedicationAdministration;
use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    private const SECTIONS = ['appointments', 'openVisits', 'dosesDue', 'vaccinationDueAlerts', 'unpaidInvoices', 'stockWarnings'];

    private User $admin;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-23 23:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->patient = Patient::factory()->create();
        $this->actingAs($this->admin);
    }

    /** @return array<string, array{?string, list<string>}> */
    public static function roleSections(): array
    {
        return [
            'Admin' => ['Admin', self::SECTIONS],
            'Doctor' => ['Doctor', ['appointments', 'openVisits', 'dosesDue', 'vaccinationDueAlerts']],
            'Nurse' => ['Nurse', ['appointments', 'openVisits', 'dosesDue', 'vaccinationDueAlerts']],
            'Receptionist' => ['Receptionist', ['appointments', 'openVisits', 'unpaidInvoices']],
            'Pharmacist' => ['Pharmacist', ['stockWarnings']],
            'no role' => [null, []],
        ];
    }

    /** @param  list<string>  $visible */
    #[DataProvider('roleSections')]
    public function test_each_role_gets_only_its_sections(?string $role, array $visible): void
    {
        $user = User::factory()->create()->givePermissionTo('view_dashboard');

        if ($role) {
            $user->assignRole($role);
        }

        $props = $this->actingAs($user)->get(route('dashboard'))->assertOk()->inertiaProps();

        foreach (self::SECTIONS as $section) {
            $this->assertSame(in_array($section, $visible, true) ? [] : null, $props[$section], $section);
        }

        $this->assertSame(in_array('openVisits', $visible, true), $props['visitTrend'] !== null);
        $this->assertSame(in_array('openVisits', $visible, true), $props['patientSummary'] !== null);
        $this->assertSame($role === 'Admin', $props['dailyPayments'] !== null);
        $this->assertSame($role === 'Admin', $props['paymentSummary'] !== null);
        $this->assertSame(in_array($role, ['Admin', 'Doctor', 'Receptionist'], true), $props['doctors'] !== null);
        $this->assertSame($visible, array_keys($props['summaries']));
    }

    public function test_visit_trend_counts_the_last_30_clinic_days_by_type(): void
    {
        $this->createVisit($this->patient, '2026-12-23 17:30:00');
        $this->createVisit($this->patient, '2026-12-23 16:30:00', 'closed');
        $this->createVisit($this->patient, '2026-12-23 03:00:00', 'closed')->update(['type' => 'IPD']);
        $this->createVisit($this->patient, '2026-11-24 17:00:00', 'closed');
        $this->createVisit($this->patient, '2026-11-24 16:59:00', 'closed');

        $trend = $this->get(route('dashboard'))->assertOk()->inertiaProps('visitTrend');

        $this->assertCount(30, $trend);
        $this->assertSame(['date' => '2026-11-25', 'opd' => 1, 'ipd' => 0], $trend[0]);
        $this->assertSame(['date' => '2026-12-23', 'opd' => 1, 'ipd' => 1], $trend[28]);
        $this->assertSame(['date' => '2026-12-24', 'opd' => 1, 'ipd' => 0], $trend[29]);
        $this->assertSame(4, array_sum(array_column($trend, 'opd')) + array_sum(array_column($trend, 'ipd')));
    }

    public function test_daily_payments_sum_by_payment_date_excluding_voided_and_out_of_range_payments(): void
    {
        $invoice = $this->createInvoice('INV-1', '2026-10-01', 500);
        $this->createPayment($invoice, 10.1, date: '2026-12-21');
        $this->createPayment($invoice, 20.2, date: '2026-12-24');
        $this->createPayment($invoice, 99, voided: true, date: '2026-12-24');
        $this->createPayment($invoice, 40, date: '2026-12-20');
        $this->createPayment($invoice, 5, date: '2026-11-02');
        $this->createPayment($invoice, 7, date: '2026-11-01');

        $this->createPayment($invoice, 7, date: '2026-12-24');
        $this->createPayment($invoice, 3, date: '2026-12-23');
        $this->createPayment($invoice, 11, date: '2026-12-25');

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('dailyPayments', 30)
            ->where('dailyPayments.0.date', '2026-11-25')
            ->where('dailyPayments.0.total', 0)
            ->where('dailyPayments.26.total', 10.1)
            ->where('dailyPayments.29.total', 27.2)
            ->where('paymentSummary.today', 27.2)
            ->where('paymentSummary.yesterday', 3));
    }

    public function test_financial_summary_can_be_granted_without_patient_billing_access(): void
    {
        $user = User::factory()->create()->givePermissionTo('view_dashboard', 'view_financial_summary');
        $this->createPayment($this->createInvoice('INV-1', '2026-12-24', 50), 10, date: '2026-12-24');

        $this->actingAs($user)->get(route('dashboard', ['section' => 'unpaidInvoices']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('paymentSummary.today', 10)
                ->where('dailyPayments.29.total', 10)
                ->whereNull('unpaidInvoices')->whereNull('expanded')
                ->whereNull('patientSummary')->whereNull('doctors'));
    }

    public function test_chart_filter_changes_both_charts_only_and_handles_new_year(): void
    {
        $this->travelTo('2026-12-31 18:00:00');
        $this->createVisit($this->patient, '2026-12-31 17:30:00');
        $this->createPayment($this->createInvoice('INV-1', '2026-12-31', 50), 10, date: '2026-12-31');

        foreach (['year' => 1, '7' => 7, '90' => 90, 'invalid' => 30] as $period => $days) {
            $this->get(route('dashboard', ['period' => $period]))->assertInertia(fn (Assert $page) => $page
                ->has('visitTrend', $days)->has('dailyPayments', $days)
                ->where('today', '2027-01-01')->where('updatedAt', '01:00:00')
                ->where('patientSummary.today', 1)->where('paymentSummary.yesterday', 10)
                ->where('paymentSummary.today', 0)->has('openVisits', 1));
        }
    }

    public function test_chart_partial_load_skips_worklists(): void
    {
        $this->createPayment($this->createInvoice('INV-1', '2026-12-24', 50), 10, date: '2026-12-24');
        $this->createVisit($this->patient, '2026-12-23 20:00:00');
        $response = $this->get(route('dashboard', ['period' => '7']));

        DB::flushQueryLog();
        DB::enableQueryLog();
        $response->assertInertia(fn (Assert $page) => $page
            ->reloadOnly(['period', 'visitTrend', 'dailyPayments'], fn (Assert $partial) => $partial
                ->where('period', '7')->has('visitTrend', 7)->has('dailyPayments', 7)
                ->where('visitTrend.6.opd', 1)->where('dailyPayments.6.total', 10)
                ->missing('unpaidInvoices')->missing('summaries')));
        DB::disableQueryLog();

        $sql = implode("\n", array_column(DB::getQueryLog(), 'query'));
        $this->assertStringNotContainsString('from "invoices"', $sql);
        $this->assertStringNotContainsString('from "appointments"', $sql);
    }

    public function test_patient_count_and_link_include_distinct_patients_with_visits_started_today(): void
    {
        $this->createVisit($this->patient, '2026-12-23 17:00:00', 'closed');
        $this->createVisit($this->patient, '2026-12-23 20:00:00');
        $this->createVisit(Patient::factory()->create(), '2026-12-22 17:00:00');
        $this->createVisit(Patient::factory()->create(), '2026-12-22 23:01:00');
        $deleted = Patient::factory()->create();
        $this->createVisit($deleted, '2026-12-23 21:00:00');
        $deleted->delete();

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('patientSummary.today', 1)->where('patientSummary.yesterday', 1)
            ->where('summaries.openVisits.detail', 2));
        $this->get(route('patients.index', ['visitedToday' => 1]))->assertInertia(fn (Assert $page) => $page
            ->where('visitedToday', true)->where('patients.total', 1)->where('patients.data.0.id', $this->patient->id));
        $user = User::factory()->create()->givePermissionTo('view_patient');
        $this->actingAs($user)->get(route('patients.index', ['visitedToday' => 1]))
            ->assertInertia(fn (Assert $page) => $page->where('visitedToday', false)->where('patients.total', 3));
    }

    public function test_dashboard_ignores_the_old_my_appointments_filter(): void
    {
        $doctor = User::factory()->create()->assignRole('Doctor');
        $this->createAppointment('2026-12-24', '10:00')->update(['doctor_id' => $doctor->id]);
        $this->createAppointment('2026-12-24', '11:00')->update(['doctor_id' => $this->admin->id]);
        $this->createAppointment('2026-12-24', '09:00');

        $this->actingAs($doctor)->get(route('dashboard', ['mine' => 1]))->assertInertia(fn (Assert $page) => $page
            ->missing('mine')->missing('canFilter')->has('appointments', 3)
            ->where('summaries.appointments.detail', 3));
    }

    public function test_preview_and_expanded_pages_keep_the_full_outstanding_balance(): void
    {
        foreach (range(1, 16) as $number) {
            $this->createInvoice("INV-$number", '2026-12-20', 10.5);
        }

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('unpaidInvoices', 5)->where('summaries.unpaidInvoices.count', 16)
            ->where('summaries.unpaidInvoices.detail', 168));
        $this->get(route('dashboard', ['section' => 'unpaidInvoices', 'page' => 99]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('page', 2)->has('unpaidInvoices', 1)
                ->where('unpaidInvoices.0.number', 'INV-16')->where('summaries.unpaidInvoices.detail', 168));
    }

    public function test_panel_partial_load_clamps_the_active_page_and_restores_the_other_preview(): void
    {
        foreach (range(1, 16) as $number) {
            $this->createInvoice("INV-$number", '2026-12-20', 10);
            $this->createAppointment('2026-12-24', '09:00');
        }

        $response = $this->get(route('dashboard', ['section' => 'unpaidInvoices', 'page' => 99]));

        DB::flushQueryLog();
        DB::enableQueryLog();
        $response->assertInertia(fn (Assert $page) => $page
            ->reloadOnly([
                'expanded', 'page', 'appointments', 'unpaidInvoices',
                'summaries.appointments', 'summaries.unpaidInvoices',
            ], fn (Assert $partial) => $partial
                ->where('expanded', 'unpaidInvoices')->where('page', 2)
                ->has('unpaidInvoices', 1)->where('unpaidInvoices.0.number', 'INV-16')
                ->has('appointments', 5)->where('summaries.appointments.count', 16)
                ->where('summaries.unpaidInvoices.detail', 160)
                ->missing('summaries.stockWarnings')->missing('visitTrend')));
        DB::disableQueryLog();

        $sql = implode("\n", array_column(DB::getQueryLog(), 'query'));
        $this->assertStringNotContainsString('from "visits"', $sql);
        $this->assertStringNotContainsString('from "medicines"', $sql);
    }

    public function test_appointments_are_todays_in_the_clinic_in_time_order_without_cancelled(): void
    {
        $noTime = $this->createAppointment('2026-12-24', null);
        $late = $this->createAppointment('2026-12-24', '14:00', 'arrived');
        $early = $this->createAppointment('2026-12-24', '08:30');
        $this->createAppointment('2026-12-24', '09:00', 'cancelled');
        $this->createAppointment('2026-12-23', '09:00');
        $this->createAppointment('2026-12-25', '09:00');

        $this->assertSame([$early->id, $late->id, $noTime->id], $this->sectionIds('appointments'));
    }

    public function test_open_visits_are_longest_open_first_with_clinic_days(): void
    {
        $today = $this->createVisit($this->patient, '2026-12-23 17:30:00');
        $yesterday = $this->createVisit(Patient::factory()->create(), '2026-12-23 16:30:00');
        $this->createVisit(Patient::factory()->create(), '2026-12-20 03:00:00', 'closed');

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('openVisits', 2)
            ->where('openVisits.0.id', $yesterday->id)->where('openVisits.0.days_open', 1)
            ->where('openVisits.1.id', $today->id)->where('openVisits.1.days_open', 0));
    }

    public function test_doses_due_are_overdue_or_due_by_the_end_of_the_clinic_day(): void
    {
        $visit = $this->createVisit($this->patient, '2026-12-23 03:00:00');
        $closed = $this->createVisit(Patient::factory()->create(), '2026-12-23 03:00:00', 'closed');
        $lastToday = $this->createDose($visit, '2026-12-24 16:59:00');
        $overdue = $this->createDose($visit, '2026-12-23 13:00:00');
        $this->createDose($visit, '2026-12-24 17:00:00');
        $this->createDose($visit, '2026-12-23 13:00:00', status: 'provided');
        $this->createDose($visit, '2026-12-23 13:00:00', orderStatus: 'on_hold');
        $this->createDose($closed, '2026-12-23 13:00:00');

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('dosesDue', 2)->where('summaries.dosesDue.detail', 1)
            ->where('dosesDue.0.id', $overdue->id)->where('dosesDue.0.is_overdue', true)
            ->where('dosesDue.1.id', $lastToday->id)->where('dosesDue.1.is_overdue', false));
    }

    public function test_unpaid_invoices_show_the_balance_oldest_first(): void
    {
        $newer = $this->createInvoice('INV-3', '2026-12-20', 30);
        $partial = $this->createInvoice('INV-1', '2026-12-01', 50.3);
        $this->createPayment($partial, 20.1);
        $this->createPayment($partial, 30.2, voided: true);
        $this->createPayment($this->createInvoice('INV-2', '2026-12-02', 10), 10);
        $this->createInvoice('INV-4', '2026-12-03', 40)->forceFill(['voided_at' => now()])->save();

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('unpaidInvoices', 2)
            ->where('unpaidInvoices.0.id', $partial->id)
            ->where('unpaidInvoices.0.balance', 30.2)
            ->where('unpaidInvoices.0.status', 'Partial')
            ->where('unpaidInvoices.1.id', $newer->id)
            ->where('unpaidInvoices.1.status', 'Unpaid'));
    }

    public function test_stock_warnings_list_each_medicine_once_with_expired_first(): void
    {
        $low = Medicine::factory()->create(['name' => 'Aspirin', 'low_stock_at' => 5]);
        $expired = Medicine::factory()->create(['name' => 'Zinc', 'low_stock_at' => 5]);
        MedicineBatch::factory()->for($expired)->create(['expiry_date' => '2026-12-23', 'remaining_quantity' => 3]);
        MedicineBatch::factory()->for(Medicine::factory())->create();

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('stockWarnings', 2)->where('summaries.stockWarnings.detail', 1)
            ->where('stockWarnings.0.id', $expired->id)
            ->where('stockWarnings.0.stock_warnings', ['low', 'expired'])
            ->where('stockWarnings.1.id', $low->id)
            ->where('stockWarnings.1.stock_warnings', ['low']));
    }

    public function test_records_of_a_deleted_patient_are_left_out(): void
    {
        $this->createAppointment('2026-12-24', '08:00');
        $this->createDose($this->createVisit($this->patient, '2026-12-23 03:00:00'), '2026-12-23 13:00:00');
        $this->createInvoice('INV-1', '2026-12-01', 10);
        $this->patient->delete();

        foreach (['appointments', 'openVisits', 'dosesDue', 'unpaidInvoices'] as $section) {
            $this->assertSame([], $this->sectionIds($section), $section);
        }
    }

    public function test_query_count_does_not_grow_with_records(): void
    {
        $this->createOneOfEach($this->patient, 1);
        $this->get(route('dashboard'));
        $before = $this->countQueries();

        $this->createOneOfEach(Patient::factory()->create(), 2);
        $this->createOneOfEach(Patient::factory()->create(), 3);

        $this->assertSame($before, $this->countQueries());
    }

    private function createOneOfEach(Patient $patient, int $number): void
    {
        $this->createAppointment('2026-12-24', '08:00', patient: $patient);
        $this->createDose($this->createVisit($patient, '2026-12-23 03:00:00'), '2026-12-23 13:00:00');
        $this->createPayment($this->createInvoice("INV-$number", '2026-12-01', 10, $patient), 5);
        Medicine::factory()->create(['low_stock_at' => 5]);
    }

    private function countQueries(): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->get(route('dashboard'))->assertOk();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    }

    /** @return list<int> */
    private function sectionIds(string $section): array
    {
        return array_column($this->get(route('dashboard'))->assertOk()->inertiaProps($section), 'id');
    }

    private function createAppointment(string $date, ?string $time, string $status = 'scheduled', ?Patient $patient = null): Appointment
    {
        return Appointment::create([
            'patient_id' => ($patient ?? $this->patient)->id, 'appointment_date' => $date, 'appointment_time' => $time,
            'type' => 'checkup', 'status' => $status, 'created_by' => $this->admin->id,
        ]);
    }

    private function createVisit(Patient $patient, string $startedAt, string $status = 'active'): Visit
    {
        $visit = $patient->visits()->make(['type' => 'OPD', 'status' => $status, 'created_by' => $this->admin->id]);
        $visit->forceFill(['created_at' => $startedAt])->save();

        return $visit;
    }

    private function createDose(Visit $visit, string $scheduledAt, string $status = 'pending', string $orderStatus = 'active'): MedicationAdministration
    {
        return $visit->medicationOrders()->create([
            'medicine_id' => Medicine::factory()->create()->id,
            'route_id' => MedicationRoute::firstOrCreate(['name' => 'Oral'])->id,
            'dosage' => 1, 'unit' => 'tablet', 'interval' => 'QD', 'duration' => 3,
            'status' => $orderStatus, 'cycle_no' => 1, 'starts_at' => now(), 'created_by' => $this->admin->id,
        ])->administrations()->create(['cycle_no' => 1, 'scheduled_at' => $scheduledAt, 'status' => $status]);
    }

    private function createInvoice(string $number, string $date, float $total, ?Patient $patient = null): Invoice
    {
        return Invoice::create([
            'patient_id' => ($patient ?? $this->patient)->id, 'number' => $number, 'date' => $date,
            'discount' => 0, 'total' => $total, 'created_by' => $this->admin->id,
        ]);
    }

    private function createPayment(Invoice $invoice, float $amount, bool $voided = false, string $date = '2026-12-10'): Payment
    {
        $payment = $invoice->payments()->make([
            'amount' => $amount, 'method' => 'cash', 'date' => $date, 'received_by' => $this->admin->id,
        ]);
        $payment->forceFill(['voided_at' => $voided ? now() : null])->save();

        return $payment;
    }
}
