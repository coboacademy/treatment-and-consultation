<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccineCourseRequest;
use App\Http\Requests\UpdateVaccineCourseRequest;
use App\Models\Patient;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Services\BillingService;
use App\Services\Vaccination\VaccinationStatusService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccineCourseController extends Controller
{
    public function store(StoreVaccineCourseRequest $request, Patient $patient, VaccinationStatusService $schedules): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $request, $patient, $schedules) {
            $vaccine = Vaccine::lockForUpdate()->findOrFail($data['vaccine_id']);
            $dates = $data['dates'];

            if ($data['schedule_type'] === 'standard') {
                $dates = $schedules->standardDates($patient, $vaccine);
                if (! $dates) {
                    throw ValidationException::withMessages(['dates' => 'No standard schedule matches this patient’s age. Check the vaccine rules or choose Custom.']);
                }
                if ($dates !== $data['dates']) {
                    throw ValidationException::withMessages(['dates' => 'The standard dates have changed. Refresh the page to review them before saving.']);
                }
            } else {
                foreach ($dates as $index => $date) {
                    if ($index && $date < $dates[$index - 1]) {
                        throw ValidationException::withMessages(['dates' => 'Enter the dose dates in chronological order.']);
                    }
                }
            }

            $course = VaccineCourse::create([
                'patient_id' => $patient->id,
                'vaccine_id' => $vaccine->id,
                'schedule_type' => $data['schedule_type'],
                'name' => $vaccine->name,
                'route' => $data['route'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            foreach ($dates as $index => $date) {
                $course->doses()->create(['number' => $index + 1, 'scheduled' => $date]);
            }
        });

        return back()->with('success', 'Vaccination schedule added.');
    }

    public function update(UpdateVaccineCourseRequest $request, Patient $patient, int $course, BillingService $billing): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($patient, $course, $data, $request, $billing) {
            $course = VaccineCourse::where('patient_id', $patient->id)->lockForUpdate()->findOrFail($course);
            $userId = $request->user()->id;
            $dose = $course->nextDose();

            if ($course->closed_at || ! $dose || $dose->id !== (int) $data['dose']) {
                throw ValidationException::withMessages(['dose' => 'This schedule has changed. Refresh the page and check the latest dose.']);
            }

            if ($data['action'] === 'close') {
                $course->closed_at = now();
                $course->closed_by = $userId;
                $course->save();

                return;
            }

            if ($data['action'] === 'record') {
                $previous = $course->doses->max('administered');
                if ($previous && $data['administered'] < $previous) {
                    throw ValidationException::withMessages(['administered' => 'Enter the dose dates in chronological order.']);
                }
                $dose->administered = $data['administered'];
                $dose->route_id = $data['route_id'] ?? null;
            } else {
                $dose->waived_at = now();
            }

            $dose->note = $data['note'] ?? null;
            $dose->recorded_by = $userId;
            $dose->save();

            if ($data['action'] === 'record') {
                $billing->chargeDose($course, $dose);
            }
        });

        return back()->with('success', 'Vaccination schedule updated.');
    }
}
