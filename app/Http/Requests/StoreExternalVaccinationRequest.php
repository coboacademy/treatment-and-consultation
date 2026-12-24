<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreExternalVaccinationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_id' => ['required', 'exists:vaccines,id'],
            'visit_id' => ['nullable', Rule::exists('visits', 'id')->where('patient_id', $this->route('patient')->id)],
            'dose_number' => ['required', 'integer', 'min:1'],
            'administered_date' => ['required', 'date', 'before_or_equal:'.now(config('app.clinic_timezone'))->toDateString()],
            'source_facility' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
