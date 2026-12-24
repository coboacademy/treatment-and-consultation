<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Permission;
use App\Enums\StockWarning;
use App\Models\Appointment;
use App\Models\MedicationAdministration;
use App\Models\Medicine;
use App\Models\Patient;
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

    private const VISIT_TREND_DAYS = 30;

    public function __invoke(Request $request, BillingService $billing): Response
    {
        $user = $request->user();
        $canViewPatients = $user->can(Permission::ViewPatient);
        $canViewVisits = $canViewPatients && $user->can(Permission::ViewVisit);
        $canViewAppointments = $canViewPatients && $user->can(Permission::ViewAppointment);
        $canViewDoses = $canViewVisits && $user->can(Permission::ViewMedicationOrder);
        $canViewVaccinations = $canViewPatients && $user->can(Permission::ViewVaccination);
        $canViewInvoices = $canViewPatients && $user->can(Permission::ViewBilling);

        return Inertia::render('dashboard/index', [
            'appointments' => $canViewAppointments ? $this->todaysAppointments() : null,
            'openVisits' => $canViewVisits ? $this->openVisits() : null,
            'dosesDue' => $canViewDoses ? $this->dosesDue() : null,
            'vaccinationDueAlerts' => $canViewVaccinations ? $this->vaccinationDueAlerts() : null,
            'unpaidInvoices' => $canViewInvoices ? $billing->unpaidInvoices() : null,
            'stockWarnings' => $user->can(Permission::ViewStock) ? $this->stockWarnings() : null,
            'visitTrend' => $canViewVisits ? $this->visitTrend() : null,
            'weeklyPayments' => $canViewInvoices ? $billing->weeklyPayments() : null,
        ]);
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
                ...$appointment->only('id', 'appointment_time', 'type', 'status'),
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
    private function visitTrend(): array
    {
        $firstDay = $this->clinicNow()->startOfDay()->subDays(self::VISIT_TREND_DAYS - 1);
        $counts = Visit::query()
            ->where('created_at', '>=', $firstDay->copy()->setTimezone(config('app.timezone')))
            ->get(['type', 'created_at'])
            ->countBy(fn (Visit $visit) => $visit->created_at
                ->setTimezone($firstDay->getTimezone())
                ->toDateString().$visit->type);

        return array_map(function (int $day) use ($firstDay, $counts) {
            $date = $firstDay->copy()->addDays($day)->toDateString();

            return ['date' => $date, 'opd' => $counts->get($date.'OPD', 0), 'ipd' => $counts->get($date.'IPD', 0)];
        }, range(0, self::VISIT_TREND_DAYS - 1));
    }

    private function clinicNow(): Carbon
    {
        return now(config('app.clinic_timezone'));
    }
}
