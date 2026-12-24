<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateVaccineCourseRequest extends FormRequest
{
    public function rules(): array
    {
        $today = now(config('app.clinic_timezone'))->toDateString();
        $dateOfBirth = $this->route('patient')->date_of_birth;

        return [
            'action' => ['required', 'in:record,waive,close'],
            'dose' => ['required', 'integer'],
            'administered' => [
                'exclude_unless:action,record',
                'required',
                'date_format:Y-m-d',
                "before_or_equal:{$today}",
                "after_or_equal:{$dateOfBirth}",
            ],
            'route_id' => ['exclude_unless:action,record', 'nullable', 'integer', 'exists:medication_routes,id'],
            'note' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
