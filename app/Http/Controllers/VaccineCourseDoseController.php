<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateVaccineCourseDoseRequest;
use App\Models\Patient;
use App\Models\VaccineCourse;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccineCourseDoseController extends Controller
{
    public function update(UpdateVaccineCourseDoseRequest $request, Patient $patient, int $course, int $dose, BillingService $billing): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($patient, $course, $dose, $data, $request, $billing) {
            $course = VaccineCourse::where('patient_id', $patient->id)->lockForUpdate()->findOrFail($course);
            $dose = $course->doses()->findOrFail($dose);

            if (! $dose->administered && ! $dose->waived_at) {
                throw ValidationException::withMessages(['dose' => 'Only an administered or waived dose can be edited.']);
            }

            if ($dose->administered) {
                $previous = $course->doses->where('number', '<', $dose->number)->max('administered');
                $next = $course->doses->where('number', '>', $dose->number)->whereNotNull('administered')->min('administered');

                if (($previous && $data['administered'] < $previous) || ($next && $data['administered'] > $next)) {
                    throw ValidationException::withMessages(['administered' => 'Enter the dose dates in chronological order.']);
                }

                $dose->administered = $data['administered'];
                $dose->route_id = $data['route_id'] ?? null;
            }

            $dose->note = $data['note'] ?? null;

            if ($dose->isDirty()) {
                $dose->corrected_by = $request->user()->id;
                $dose->corrected_at = now();
                $dose->save();
                $billing->moveDoseCharge($dose);
            }
        });

        return back()->with('success', 'Vaccine dose updated.');
    }
}
