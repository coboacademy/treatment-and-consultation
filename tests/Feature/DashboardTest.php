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
            'Pharmacist' => ['Pharmacist', ['openVisits', 'stockWarnings']],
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
        $this->assertSame(in_array('unpaidInvoices', $visible, true), $props['weeklyPayments'] !== null);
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

    public function test_weekly_payments_total_eight_weeks_from_monday_without_voided(): void
    {
        $invoice = $this->createInvoice('INV-1', '2026-10-01', 500);
        $this->createPayment($invoice, 10.1, date: '2026-12-21');
        $this->createPayment($invoice, 20.2, date: '2026-12-24');
        $this->createPayment($invoice, 99, voided: true, date: '2026-12-24');
        $this->createPayment($invoice, 40, date: '2026-12-20');
        $this->createPayment($invoice, 5, date: '2026-11-02');
        $this->createPayment($invoice, 7, date: '2026-11-01');

        $weeks = $this->get(route('dashboard'))->assertOk()->inertiaProps('weeklyPayments');

        $this->assertCount(8, $weeks);
        $this->assertEquals(['week_start' => '2026-11-02', 'total' => 5], $weeks[0]);
        $this->assertEquals(['week_start' => '2026-12-14', 'total' => 40], $weeks[6]);
        $this->assertEquals(['week_start' => '2026-12-21', 'total' => 30.3], $weeks[7]);
    }

    public function test_appointments_are_todays_in_the_clinic_in_time_order_without_cancelled(): void
    {
        $noTime = $this->createAppointment('2026-12-24', null);
        $late = $this->createAppointment('2026-12-24', '14:00', 'completed');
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
            ->has('dosesDue', 2)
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
            ->has('stockWarnings', 2)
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
