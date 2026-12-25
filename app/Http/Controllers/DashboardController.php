<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Permission;
use App\Enums\StockWarning;
use App\Models\Appointment;
use App\Models\MedicationAdministration;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\Visit;
use App\Services\BillingService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const ALERT_DAYS = 7;

    private const RECENT_VACCINATION_DAYS = 90;

    private const PREVIEW_SIZE = 5;

    private const PAGE_SIZE = 15;

    public function __invoke(Request $request, BillingService $billing): Response
    {
        $user = $request->user();
        $now = $this->clinicNow();
        $today = $now->copy()->startOfDay();
        $period = $request->query('period');

        if (! in_array($period, ['7', '30', '90', 'year'], true)) {
            $period = '30';
        }

        $firstDay = $period === 'year' ? $today->copy()->startOfYear() : $today->copy()->subDays((int) $period - 1);
        $canViewPatients = $user->can(Permission::ViewPatient);
        $canViewAppointments = $canViewPatients && $user->can(Permission::ViewAppointment);
        $canViewVisits = $canViewPatients && $user->can(Permission::ViewVisit);
        $canViewDoses = $canViewVisits && $user->can(Permission::ViewMedicationOrder);
        $canViewVaccinations = $canViewPatients && $user->can(Permission::ViewVaccination);
        $canViewInvoices = $canViewPatients && $user->can(Permission::ViewBilling);
        $canViewStock = $user->can(Permission::ViewStock);
        $showVisits = $canViewVisits && $user->canAny([
            Permission::ViewAppointment, Permission::CreateVisit, Permission::ViewConsultation,
            Permission::ViewMedicationOrder, Permission::ViewSurveillance, Permission::ViewBilling,
        ]);
        $sectionQueries = [
            'appointments' => $canViewAppointments ? fn () => $this->todaysAppointments() : null,
            'openVisits' => $showVisits ? fn () => $this->openVisits() : null,
            'dosesDue' => $canViewDoses ? fn () => $this->dosesDue() : null,
            'vaccinationDueAlerts' => $canViewVaccinations ? fn () => $this->vaccinationDueAlerts() : null,
            'unpaidInvoices' => $canViewInvoices ? fn () => $billing->unpaidInvoices() : null,
            'stockWarnings' => $canViewStock ? fn () => $this->stockWarnings() : null,
        ];
        $requestedSection = $request->query('section');

        if (! is_string($requestedSection) || ! isset($sectionQueries[$requestedSection])) {
            $requestedSection = null;
        }

        $loadedRows = [];
        $loadRows = function (string $key) use ($sectionQueries, &$loadedRows): array {
            return $loadedRows[$key] ??= $sectionQueries[$key]();
        };

        $expanded = fn (): ?string => $requestedSection !== null && $loadRows($requestedSection) !== []
            ? $requestedSection : null;
        $page = fn (): int => $expanded() === null
            ? 1
            : min(max(1, $request->integer('page')), (int) ceil(count($loadRows($requestedSection)) / self::PAGE_SIZE));

        $sections = [];
        $summaries = [];

        foreach ($sectionQueries as $key => $query) {
            $sections[$key] = null;

            if ($query === null) {
                continue;
            }

            $sections[$key] = function () use ($key, $loadRows, $requestedSection, $page): array {
                $rows = $loadRows($key);

                return $key === $requestedSection
                    ? array_slice($rows, ($page() - 1) * self::PAGE_SIZE, self::PAGE_SIZE)
                    : array_slice($rows, 0, self::PREVIEW_SIZE);
            };

            $summaries[$key] = fn () => $this->sectionSummary($key, $loadRows($key));
        }

        $canViewPayments = $user->can(Permission::ViewFinancialSummary);
        $paymentData = null;
        $loadPayments = function () use ($billing, $firstDay, $today, &$paymentData): array {
            return $paymentData ??= $this->paymentData($billing, $firstDay, $today);
        };

        return Inertia::render('dashboard/index', [
            ...$sections,
            'summaries' => $summaries,
            'expanded' => $expanded,
            'page' => $page,
            'pageSize' => self::PAGE_SIZE,
            'period' => $period,
            'today' => $today->toDateString(),
            'updatedAt' => $now->format('H:i:s'),
            'doctors' => $canViewPatients && $user->can(Permission::CreateAppointment)
                ? fn () => User::query()->doctors()->orderBy('name')->get(['id', 'name']) : null,
            'patientSummary' => $showVisits ? fn () => $this->patientSummary($now) : null,
            'visitTrend' => $showVisits ? fn () => $this->visitTrend($firstDay, $now) : null,
            'paymentSummary' => $canViewPayments ? fn () => $loadPayments()['summary'] : null,
            'dailyPayments' => $canViewPayments ? fn () => $loadPayments()['days'] : null,
        ]);
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return array{count: int, detail: int|float}
     */
    private function sectionSummary(string $key, array $rows): array
    {
        $detail = match ($key) {
            'appointments' => collect($rows)->whereStrict('status', AppointmentStatus::Scheduled->value)->count(),
            'openVisits' => collect($rows)->where('type', 'OPD')->where('days_open', '>', 0)->count(),
            'dosesDue', 'vaccinationDueAlerts' => collect($rows)->where('is_overdue', true)->count(),
            'unpaidInvoices' => round(array_sum(array_column($rows, 'balance')), 2),
            'stockWarnings' => count(array_filter($rows, fn ($row) => in_array(StockWarning::Expired, $row['stock_warnings'], true))),
        };

        return ['count' => count($rows), 'detail' => $detail];
    }

    /** @return array{summary: array{today: float, yesterday: float}, days: list<array{date: string, total: float}>} */
    private function paymentData(BillingService $billing, Carbon $firstDay, Carbon $today): array
    {
        $days = $billing->dailyPayments($firstDay->min($today->copy()->subDay()), $today);
        $summary = [
            'today' => $days[count($days) - 1]['total'],
            'yesterday' => $days[count($days) - 2]['total'],
        ];

        if ($firstDay->isSameDay($today)) {
            array_shift($days);
        }

        return ['summary' => $summary, 'days' => $days];
    }

    /** @return array{today: int, yesterday: int} */
    private function patientSummary(Carbon $now): array
    {
        $count = fn (Carbon $until) => Patient::query()->withVisitStartedOn($until)->count();

        return ['today' => $count($now), 'yesterday' => $count($now->copy()->subDay())];
    }

    /** @return list<array<string, mixed>> */
    private function todaysAppointments(): array
    {
        return Appointment::query()
            ->with('patient')
            ->whereHas('patient')
            ->whereDate('appointment_date', $this->clinicNow()->toDateString())
            ->where('status', '!=', AppointmentStatus::Cancelled)
            ->orderByRaw('appointment_time is null')
            ->orderBy('appointment_time')
            ->orderBy('id')
            ->get()
            ->map(fn (Appointment $appointment) => [
                ...$appointment->only('id', 'appointment_time', 'type'),
                'status' => $appointment->status->value,
                'patient' => $appointment->patient->only(Patient::NAME_FIELDS),
            ])
            ->all();
    }

    /** @return list<array<string, mixed>> */
    private function openVisits(): array
    {
        $today = $this->clinicNow()->startOfDay();

        return Visit::query()
            ->with('patient')
            ->whereHas('patient')
            ->where('status', 'active')
            ->orderBy('created_at')
            ->orderBy('id')
            ->get()
            ->map(fn (Visit $visit) => [
                ...$visit->only('id', 'type', 'created_at'),
                'days_open' => (int) $visit->created_at
                    ->setTimezone($today->getTimezone())
                    ->startOfDay()
                    ->diffInDays($today),
                'patient' => $visit->patient->only(Patient::NAME_FIELDS),
            ])
            ->all();
    }

    /** @return list<array<string, mixed>> */
    private function dosesDue(): array
    {
        $endOfToday = $this->clinicNow()->endOfDay()->setTimezone(config('app.timezone'));

        return MedicationAdministration::query()
            ->with(['medicationOrder.medicine', 'medicationOrder.visit.patient'])
            ->where('status', 'pending')
            ->where('scheduled_at', '<=', $endOfToday)
            ->whereHas('medicationOrder', fn ($query) => $query
                ->where('status', 'active')
                ->whereHas('visit', fn ($query) => $query
                    ->where('status', 'active')
                    ->whereHas('patient')))
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get()
            ->map(fn (MedicationAdministration $dose) => [
                'id' => $dose->id,
                'visit_id' => $dose->medicationOrder->visit_id,
                'medicine' => $dose->medicationOrder->medicine?->label,
                'dosage' => (float) $dose->medicationOrder->dosage,
                'unit' => $dose->medicationOrder->unit,
                'scheduled_at' => $dose->scheduled_at,
                'is_overdue' => $dose->scheduled_at->isPast(),
                'patient' => $dose->medicationOrder->visit->patient->only(Patient::NAME_FIELDS),
            ])
            ->all();
    }

    /** @return list<array<string, mixed>> */
    private function vaccinationDueAlerts(): array
    {
        $today = $this->clinicNow()->toDateString();
        $until = $this->clinicNow()->addDays(self::ALERT_DAYS);
        $recentDate = $this->clinicNow()->subDays(self::RECENT_VACCINATION_DAYS)->toDateString();
        $vaccines = Vaccine::with('ageRules')->get(['id', 'name']);

        $patients = Patient::query()
            ->where(fn ($query) => $query
                ->whereHas('vaccinations', fn ($query) => $query->where('administered_date', '>=', $recentDate))
                ->orWhereHas('vaccineCourses.doses', fn ($query) => $query->where('administered', '>=', $recentDate))
                ->orWhereHas('vaccineCourses', fn ($query) => $query
                    ->whereNull('closed_at')
                    ->whereHas('doses', fn ($query) => $query
                        ->whereNull('administered')
                        ->whereNull('waived_at')
                        ->where('scheduled', '<=', $until->toDateString()))))
            ->with(['vaccinations', 'vaccineCourses.doses'])
            ->get();

        $dueAlerts = [];

        foreach ($patients as $patient) {
            foreach ($patient->vaccineAlerts($vaccines, $until) as $alert) {
                $dueAlerts[] = [
                    ...$alert,
                    'patient' => $patient->only(Patient::NAME_FIELDS),
                    'is_overdue' => $alert['due_date'] < $today,
                ];
            }
        }

        usort($dueAlerts, fn ($a, $b) => $a['due_date'] <=> $b['due_date']);

        return $dueAlerts;
    }

    /** @return list<array<string, mixed>> */
    private function stockWarnings(): array
    {
        return Medicine::query()
            ->with('unit')
            ->withStockWarnings()
            ->where(function ($query) {
                foreach (StockWarning::cases() as $warning) {
                    $query->orWhere(fn ($query) => $query->whereStockWarning($warning));
                }
            })
            ->orderBy('name')
            ->orderBy('id')
            ->get()
            ->sortBy(fn (Medicine $medicine) => match (true) {
                in_array(StockWarning::Expired, $medicine->stock_warnings, true) => 0,
                in_array(StockWarning::Low, $medicine->stock_warnings, true) => 1,
                default => 2,
            })
            ->map(fn (Medicine $medicine) => [
                ...$medicine->only('id', 'label', 'stock_quantity', 'stock_warnings'),
                'unit' => $medicine->unit?->only('id', 'name'),
            ])
            ->values()
            ->all();
    }

    /** @return list<array{date: string, opd: int, ipd: int}> */
    private function visitTrend(Carbon $firstDay, Carbon $now): array
    {
        $days = (int) $firstDay->diffInDays($now->copy()->startOfDay());
        $counts = Visit::query()
            ->whereHas('patient')
            ->whereBetween('created_at', [
                $firstDay->copy()->setTimezone(config('app.timezone')),
                $now->copy()->setTimezone(config('app.timezone')),
            ])
            ->get(['type', 'created_at'])
            ->countBy(fn (Visit $visit) => $visit->created_at
                ->setTimezone($firstDay->getTimezone())
                ->toDateString().$visit->type);

        return array_map(function (int $day) use ($firstDay, $counts) {
            $date = $firstDay->copy()->addDays($day)->toDateString();

            return ['date' => $date, 'opd' => $counts->get($date.'OPD', 0), 'ipd' => $counts->get($date.'IPD', 0)];
        }, range(0, $days));
    }

    private function clinicNow(): Carbon
    {
        return now(config('app.clinic_timezone'));
    }
}
