<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Http\Requests\UpdateAppointmentRequest;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Vaccine;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    private const VACCINE_ALERT_DAYS = 7;

    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $date = $request->query('date');
        $status = $request->query('status');

        return Inertia::render('appointments/index', [
            'appointments' => Appointment::with(['patient', 'createdBy'])
                ->latest()
                ->when($search, fn ($query) => $query->whereHas('patient', fn ($query) => $query
                    ->where('khmer_first_name', 'like', "%{$search}%")
                    ->orWhere('khmer_last_name', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")))
                ->when($date, fn ($query) => $query->whereDate('appointment_date', $date))
                ->when($status, fn ($query) => $query->where('status', $status))
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Appointment $appointment) => [
                    ...$appointment->only('id', 'appointment_time', 'type', 'status', 'notes', 'created_at'),
                    'patient' => $appointment->patient?->only('id', 'khmer_first_name', 'khmer_last_name'),
                    'appointment_date' => $appointment->appointment_date->toDateString(),
                    'has_vaccine_alerts' => ! empty($appointment->vaccine_alerts),
                    'created_by' => $appointment->createdBy?->name,
                ]),
            'search' => $search,
            'date' => $date,
            'status' => $status,
        ]);
    }

    public function store(StoreAppointmentRequest $request): RedirectResponse
    {
        $patient = Patient::findOrFail($request->validated('patient_id'));

        Appointment::create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
            'vaccine_alerts' => $this->upcomingVaccineAlerts($patient) ?: null,
        ]);

        return redirect()->route('appointments.index')
            ->with('success', 'Appointment created successfully');
    }

    public function update(UpdateAppointmentRequest $request, Appointment $appointment): RedirectResponse
    {
        $appointment->update($request->validated());

        return redirect()->route('appointments.index')
            ->with('success', 'Appointment updated successfully');
    }

    public function destroy(Appointment $appointment): RedirectResponse
    {
        $appointment->delete();

        return redirect()->route('appointments.index')
            ->with('success', 'Appointment deleted successfully');
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function upcomingVaccineAlerts(Patient $patient): array
    {
        $latestDueDate = Carbon::now()->addDays(self::VACCINE_ALERT_DAYS);
        $alerts = [];

        foreach (Vaccine::with('ageRules')->orderBy('name')->get(['id', 'name']) as $vaccine) {
            $nextDose = $patient->nextDoseForVaccine($vaccine);
            $dueDate = $nextDose['next_dose_due_date'];

            if ($dueDate === null || Carbon::parse($dueDate)->gt($latestDueDate)) {
                continue;
            }

            $alerts[] = [
                'vaccine_name' => $vaccine->name,
                'dose_number' => $nextDose['next_dose_number'],
                'doses_completed' => $nextDose['doses_completed'],
                'total_doses' => $nextDose['total_doses'],
                'due_date' => $dueDate,
            ];
        }

        return $alerts;
    }
}
