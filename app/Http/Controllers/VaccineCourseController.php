<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Services\Vaccination\VaccinationStatusService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccineCourseController extends Controller
{
    public function store(Request $request, Patient $patient, VaccinationStatusService $schedules): RedirectResponse
    {
        $data = $request->validate([
            'vaccine_id' => ['required', 'integer', 'exists:vaccines,id'],
            'schedule_type' => ['required', 'in:standard,custom'],
            'route' => ['nullable', 'string', 'max:50'],
            'dates' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'dates.*' => ['required', 'date_format:Y-m-d'],
        ]);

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

    public function update(Request $request, Patient $patient, int $course): RedirectResponse
    {
        $data = $request->validate([
            'action' => ['required', 'in:record,waive,close'],
            'dose' => ['required', 'integer'],
            'administered' => ['exclude_unless:action,record', 'required', 'date_format:Y-m-d', 'before_or_equal:'.now(config('app.clinic_timezone'))->toDateString(), 'after_or_equal:'.$patient->date_of_birth],
            'note' => ['nullable', 'string', 'max:2000'],
        ]);

        DB::transaction(function () use ($patient, $course, $data, $request) {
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
            } else {
                $dose->waived_at = now();
            }

            $dose->note = $data['note'] ?? null;
            $dose->recorded_by = $userId;
            $dose->save();
        });

        return back()->with('success', 'Vaccination schedule updated.');
    }
}
