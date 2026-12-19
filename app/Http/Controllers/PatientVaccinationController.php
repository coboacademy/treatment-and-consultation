<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientVaccinationRequest;
use App\Http\Requests\UpdatePatientVaccinationRequest;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\PatientVaccination;
use App\Models\Vaccine;
use App\Models\VaccinationSeries;
use Illuminate\Http\Request;

class PatientVaccinationController extends Controller
{
    public function index(Request $request, Patient $patient)
    {
        $perPage = $request->query('per_page', 10);

        return $patient->vaccinations()
            ->with(['vaccine', 'administeredBy', 'lot'])
            ->latest()
            ->paginate($perPage)
            ->through(fn ($v) => [
                'id' => $v->id,
                'series_id' => $v->series_id,
                'visit_id' => $v->visit_id,
                'vaccine_lot_id' => $v->vaccine_lot_id,
                'screening_id' => $v->screening_id,
                'vaccine' => $v->vaccine ? ['id' => $v->vaccine->id, 'name' => $v->vaccine->name] : null,
                'lot' => $v->lot ? [
                    'id' => $v->lot->id,
                    'lot_number' => $v->lot->lot_number,
                    'expiry_date' => $v->lot->expiry_date?->toDateString(),
                ] : null,
                'dose_number' => $v->dose_number,
                'source' => $v->source,
                'source_facility' => $v->source_facility,
                'fee' => (float) $v->fee,
                'covered_by_package' => $v->covered_by_package,
                'administered_date' => $v->administered_date,
                'notes' => $v->notes,
                'administered_by' => $v->administeredBy?->name,
                'created_at' => $v->created_at,
            ]);
    }

    public function store(StorePatientVaccinationRequest $request, Patient $patient)
    {
        $validatedData = $request->validated();

        $series = VaccinationSeries::firstOrCreate(
            [
                'patient_id' => $patient->id,
                'vaccine_id' => $request->vaccine_id,
                'status' => 'active',
            ],
            [
                'started_at' => now(),
                'created_by' => auth()->id(),
            ],
        );

        $vaccination = $patient->vaccinations()->create(array_merge(
            $validatedData,
            [
                'series_id' => $series->id,
                'administered_by' => auth()->id(),
            ]
        ));

        $vaccine = Vaccine::find($request->vaccine_id);
        if ($vaccine) {
            $nextDose = $patient->nextDoseForVaccine($vaccine);

            if ($nextDose['next_dose_number'] && $nextDose['next_dose_due_date']) {
                $hasAppointment = Appointment::where('patient_id', $patient->id)
                    ->where('appointment_date', $nextDose['next_dose_due_date'])
                    ->where('type', 'vaccination')
                    ->where('status', 'scheduled')
                    ->exists();

                if (! $hasAppointment) {
                    Appointment::create([
                        'patient_id' => $patient->id,
                        'appointment_date' => $nextDose['next_dose_due_date'],
                        'type' => 'vaccination',
                        'notes' => "{$vaccine->name} Dose {$nextDose['next_dose_number']} follow-up (First dose: {$vaccination->administered_date})",
                        'created_by' => auth()->id(),
                    ]);
                }
            }
        }

        return back()->with('success', 'patients.vaccination.recorded');
    }

    public function update(UpdatePatientVaccinationRequest $request, Patient $patient, PatientVaccination $vaccination)
    {
        $vaccination->update($request->validated());

        return back()->with('success', 'patients.vaccination.recordUpdated');
    }

    public function destroy(Patient $patient, PatientVaccination $vaccination)
    {
        $vaccination->delete();

        return back()->with('success', 'patients.vaccination.recordDeleted');
    }
}
