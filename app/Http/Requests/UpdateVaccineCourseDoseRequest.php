<?php

namespace App\Http\Requests;

use App\Models\VaccineCourseDose;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVaccineCourseDoseRequest extends FormRequest
{
    public function rules(): array
    {
        $today = now(config('app.clinic_timezone'))->toDateString();
        $dateOfBirth = $this->route('patient')->date_of_birth;
        $isWaived = VaccineCourseDose::whereKey($this->route('dose'))
            ->where('course_id', $this->route('course'))
            ->whereNotNull('waived_at')
            ->exists();

        return [
            'administered' => [
                Rule::excludeIf($isWaived),
                'required',
                'date_format:Y-m-d',
                "before_or_equal:{$today}",
                "after_or_equal:{$dateOfBirth}",
            ],
            'route_id' => [Rule::excludeIf($isWaived), 'nullable', 'integer', 'exists:medication_routes,id'],
            'note' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
