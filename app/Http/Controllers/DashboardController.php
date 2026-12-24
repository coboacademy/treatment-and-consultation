<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\Patient;
use App\Models\Vaccine;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const ALERT_DAYS = 7;

    private const RECENT_VACCINATION_DAYS = 90;

    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $canViewPatients = $user->can(Permission::ViewPatient);
        $canViewDueAlerts = $canViewPatients && $user->can(Permission::ViewVaccination);

        return Inertia::render('dashboard/index', [
            'vaccinationDueAlerts' => $canViewDueAlerts ? $this->vaccinationDueAlerts() : null,
            'patientCount' => $canViewPatients ? Patient::count() : null,
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function vaccinationDueAlerts(): array
    {
        $today = Carbon::now()->toDateString();
        $until = Carbon::now()->addDays(self::ALERT_DAYS);
        $recentDate = Carbon::now()->subDays(self::RECENT_VACCINATION_DAYS)->toDateString();
        $vaccines = Vaccine::with('ageRules')->get(['id', 'name']);

        $patients = Patient::query()
            ->whereHas('vaccinations', fn ($query) => $query->where('administered_date', '>=', $recentDate))
            ->orWhereHas('vaccineCourses.doses', fn ($query) => $query->where('administered', '>=', $recentDate))
            ->orWhereHas('vaccineCourses', fn ($query) => $query
                ->whereNull('closed_at')
                ->whereHas('doses', fn ($query) => $query
                    ->whereNull('administered')
                    ->whereNull('waived_at')
                    ->where('scheduled', '<=', $until->toDateString())))
            ->with(['vaccinations', 'vaccineCourses.doses'])
            ->get();

        $dueAlerts = [];

        foreach ($patients as $patient) {
            foreach ($patient->vaccineAlerts($vaccines, $until) as $alert) {
                $dueAlerts[] = [
                    ...$alert,
                    'patient' => $patient->only([
                        'id', 'khmer_first_name', 'khmer_last_name', 'first_name', 'last_name',
                    ]),
                    'is_overdue' => $alert['due_date'] < $today,
                ];
            }
        }

        usort($dueAlerts, fn ($a, $b) => [$a['is_overdue'] ? 0 : 1, $a['due_date']] <=> [$b['is_overdue'] ? 0 : 1, $b['due_date']]);

        return $dueAlerts;
    }
}
