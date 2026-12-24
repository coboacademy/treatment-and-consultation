<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Permission;
use App\Http\Requests\CancelAppointmentRequest;
use App\Http\Requests\RescheduleAppointmentRequest;
use App\Http\Requests\StoreAppointmentRequest;
use App\Http\Requests\UpdateAppointmentRequest;
use App\Models\Appointment;
use App\Models\User;
use App\Models\Vaccine;
use App\Services\AppointmentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    private const ALL_DATES = 'all';

    private const NOT_UPDATED = 'not_updated';

    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $date = $this->getDate($request);
        $status = $request->query('status');
        $doctorId = $request->integer('doctor') ?: null;
        $user = $request->user();
        $vaccines = Vaccine::with('ageRules')->get(['id', 'name']);

        return Inertia::render('appointments/index', [
            'appointments' => Appointment::query()
                ->withSummary()
                ->whereHas('patient', fn ($query) => $query
                    ->when($search, fn ($query) => $query->where(fn ($query) => $query
                        ->where('khmer_first_name', 'like', "%{$search}%")
                        ->orWhere('khmer_last_name', 'like', "%{$search}%")
                        ->orWhere('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('phone_number', 'like', "%{$search}%"))))
                ->when($date, fn ($query) => $query->whereDate('appointment_date', $date))
                ->when($doctorId, fn ($query) => $query->where('doctor_id', $doctorId))
                ->when($status, fn ($query) => $status === self::NOT_UPDATED
                    ? $query->notUpdated()
                    : $query->where('status', $status))
                ->orderByDesc('appointment_date')
                ->orderByRaw('appointment_time is null')
                ->orderBy('appointment_time')
                ->orderBy('id')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Appointment $appointment) => $appointment->summary($user, $vaccines)),
            'doctors' => User::query()->doctors()->orderBy('name')->get(['id', 'name']),
            'today' => Appointment::today(),
            'search' => $search,
            'date' => $date,
            'status' => $status,
            'doctor' => $doctorId,
        ]);
    }

    public function store(StoreAppointmentRequest $request, AppointmentService $appointments): RedirectResponse
    {
        $appointments->book($request->validated(), $request->user());

        return $this->backToList()->with('success', 'Appointment created successfully');
    }

    public function update(UpdateAppointmentRequest $request, Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        $appointments->save($appointment, $request->validated());

        return $this->backToList()->with('success', 'Appointment updated successfully');
    }

    public function destroy(Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        return $appointments->delete($appointment)
            ? $this->backToList()->with('success', 'Appointment deleted successfully')
            : $this->backToList()->with('error', 'Only a scheduled appointment can be deleted.');
    }

    public function arrive(Request $request, Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        abort_unless($appointment->patient()->exists(), 404);

        $user = $request->user();
        $startsVisit = $appointment->type->startsVisit();

        if ($startsVisit) {
            Gate::authorize(Permission::CreateVisit);
        }

        if (! $appointments->arrive($appointment, $user)) {
            return $this->backToList()
                ->with('error', 'Only an appointment scheduled for today can be marked as arrived.');
        }

        $canOpenPatient = $user->can(Permission::ViewPatient)
            && $user->can($startsVisit ? Permission::ViewVisit : Permission::ViewVaccination);

        $redirect = $canOpenPatient
            ? redirect()->route('patients.show', [
                'patient' => $appointment->patient_id,
                ...($startsVisit
                    ? ['visit' => $appointment->refresh()->visit_id, 'section' => 'visit-history']
                    : ['section' => 'vaccination']),
            ])
            : $this->backToList();

        return $redirect->with('success', 'Patient marked as arrived');
    }

    public function cancel(CancelAppointmentRequest $request, Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        return $appointments->cancel($appointment, $request->validated('reason'))
            ? $this->backToList()->with('success', 'Appointment cancelled successfully')
            : $this->backToList()->with('error', 'Only a scheduled appointment can be cancelled.');
    }

    public function noShow(Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        return $appointments->markNoShow($appointment)
            ? $this->backToList()->with('success', 'Appointment marked as no show')
            : $this->backToList()->with('error', 'Only a scheduled appointment that is not in the future can be marked as no show.');
    }

    public function reschedule(RescheduleAppointmentRequest $request, Appointment $appointment, AppointmentService $appointments): RedirectResponse
    {
        if (! in_array($appointment->status, [AppointmentStatus::Cancelled, AppointmentStatus::NoShow], true)) {
            return $this->backToList()
                ->with('error', 'Only a cancelled or no show appointment can be rescheduled.');
        }

        $appointments->reschedule($appointment, $request->validated());

        return $this->backToList()->with('success', 'Appointment rescheduled successfully');
    }

    private function getDate(Request $request): ?string
    {
        $date = $request->query('date');

        if ($date === self::ALL_DATES) {
            return null;
        }

        return is_string($date) && Date::hasFormat($date, 'Y-m-d') ? $date : Appointment::today();
    }

    private function backToList(): RedirectResponse
    {
        return back(fallback: route('appointments.index'));
    }
}
