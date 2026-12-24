<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientVaccinationRequest;
use App\Http\Requests\UpdatePatientVaccinationRequest;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\PatientVaccination;
use App\Models\VaccinationSeries;
use App\Models\Vaccine;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class PatientVaccinationController extends Controller
{
    public function index(Request $request, Patient $patient): LengthAwarePaginator
    {
        $perPage = $request->query('per_page', 10);

        return $patient->vaccinations()
            ->with(['vaccine', 'administeredBy', 'lot'])
            ->latest()
            ->paginate($perPage)
            ->through(fn (PatientVaccination $vaccination) => [
                'id' => $vaccination->id,
                'series_id' => $vaccination->series_id,
                'visit_id' => $vaccination->visit_id,
                'vaccine_lot_id' => $vaccination->vaccine_lot_id,
                'screening_id' => $vaccination->screening_id,
                'vaccine' => $vaccination->vaccine ? ['id' => $vaccination->vaccine->id, 'name' => $vaccination->vaccine->name] : null,
                'lot' => $vaccination->lot ? [
                    'id' => $vaccination->lot->id,
                    'lot_number' => $vaccination->lot->lot_number,
                    'expiry_date' => $vaccination->lot->expiry_date?->toDateString(),
                ] : null,
                'dose_number' => $vaccination->dose_number,
                'source' => $vaccination->source,
                'source_facility' => $vaccination->source_facility,
                'fee' => (float) $vaccination->fee,
                'covered_by_package' => $vaccination->covered_by_package,
                'administered_date' => $vaccination->administered_date,
                'notes' => $vaccination->notes,
                'administered_by' => $vaccination->administeredBy?->name,
                'created_at' => $vaccination->created_at,
            ]);
    }

    public function store(StorePatientVaccinationRequest $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validated();

        $series = VaccinationSeries::firstOrCreate(
            [
                'patient_id' => $patient->id,
                'vaccine_id' => $validated['vaccine_id'],
                'status' => 'active',
            ],
            [
                'started_at' => now(),
                'created_by' => auth()->id(),
            ],
        );

        $vaccination = $patient->vaccinations()->create([
            ...$validated,
            'series_id' => $series->id,
            'administered_by' => auth()->id(),
        ]);

        $vaccine = Vaccine::find($validated['vaccine_id']);

        if ($vaccine) {
            $this->scheduleNextDose($patient, $vaccine, $vaccination);
        }

        return back()->with('success', 'Vaccination recorded successfully');
    }

    public function update(UpdatePatientVaccinationRequest $request, Patient $patient, PatientVaccination $vaccination): RedirectResponse
    {
        abort_unless($vaccination->patient_id === $patient->id, 404);

        $vaccination->update($request->validated());

        return back()->with('success', 'Vaccination record updated successfully');
    }

    public function destroy(Patient $patient, PatientVaccination $vaccination): RedirectResponse
    {
        abort_unless($vaccination->patient_id === $patient->id, 404);

        $vaccination->delete();

        return back()->with('success', 'Vaccination record deleted successfully');
    }

    private function scheduleNextDose(Patient $patient, Vaccine $vaccine, PatientVaccination $vaccination): void
    {
        $nextDose = $patient->nextDoseForVaccine($vaccine);

        if (! $nextDose['next_dose_number'] || ! $nextDose['next_dose_due_date']) {
            return;
        }

        $hasAppointment = Appointment::where('patient_id', $patient->id)
            ->where('appointment_date', $nextDose['next_dose_due_date'])
            ->where('type', 'vaccination')
            ->where('status', 'scheduled')
            ->exists();

        if ($hasAppointment) {
            return;
        }

        Appointment::create([
            'patient_id' => $patient->id,
            'appointment_date' => $nextDose['next_dose_due_date'],
            'type' => 'vaccination',
            'notes' => "{$vaccine->name} Dose {$nextDose['next_dose_number']} follow-up (First dose: {$vaccination->administered_date})",
            'created_by' => auth()->id(),
        ]);
    }
}
