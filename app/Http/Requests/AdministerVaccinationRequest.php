<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AdministerVaccinationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_id' => ['required', 'exists:vaccines,id'],
            'series_id' => ['required', 'exists:vaccination_series,id'],
            'screening_id' => ['required', 'exists:vaccination_screenings,id'],
            'vaccine_lot_id' => ['required', 'exists:vaccine_lots,id'],
            'dose_number' => ['required', 'integer', 'min:1'],
            'administered_date' => ['required', 'date', 'before_or_equal:'.now(config('app.clinic_timezone'))->toDateString()],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'use_package' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
