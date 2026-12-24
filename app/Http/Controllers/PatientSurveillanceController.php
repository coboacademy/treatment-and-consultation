<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientSurveillanceRequest;
use App\Http\Requests\UpdatePatientSurveillanceRequest;
use App\Models\Patient;
use App\Models\PatientSurveillance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Pagination\LengthAwarePaginator;

class PatientSurveillanceController extends Controller
{
    public function index(Patient $patient): LengthAwarePaginator
    {
        return $patient->surveillance()
            ->with('createdBy')
            ->latest()
            ->paginate(10)
            ->through(fn (PatientSurveillance $surveillance) => [
                'id' => $surveillance->id,
                'systolic' => $surveillance->systolic,
                'diastolic' => $surveillance->diastolic,
                'pulse' => $surveillance->pulse,
                'temperature' => (float) $surveillance->temperature,
                'rr' => $surveillance->rr,
                'spo2' => $surveillance->spo2,
                'o2_supply' => $surveillance->o2_supply,
                'note' => $surveillance->note,
                'created_by' => $surveillance->createdBy?->name,
                'created_at' => $surveillance->created_at,
            ]);
    }

    public function store(StorePatientSurveillanceRequest $request, Patient $patient): RedirectResponse
    {
        $patient->surveillance()->create(array_merge(
            $request->validated(),
            ['created_by' => auth()->id()]
        ));

        return back()->with('success', 'Surveillance record created successfully');
    }

    public function update(UpdatePatientSurveillanceRequest $request, Patient $patient, PatientSurveillance $surveillance): RedirectResponse
    {
        abort_unless($surveillance->patient_id === $patient->id, 404);

        $surveillance->update($request->validated());

        return back()->with('success', 'Surveillance record updated successfully');
    }

    public function destroy(Patient $patient, PatientSurveillance $surveillance): RedirectResponse
    {
        abort_unless($surveillance->patient_id === $patient->id, 404);

        $surveillance->delete();

        return back()->with('success', 'Surveillance record deleted successfully');
    }
}
