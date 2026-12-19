<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVaccinationAdverseEventRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'patient_vaccination_id' => ['nullable', 'exists:patient_vaccinations,id'],
            'vaccine_id' => ['nullable', 'exists:vaccines,id'],
            'reaction' => ['required', 'string', 'max:2000'],
            'severity' => ['required', 'string', 'in:mild,moderate,severe'],
            'action_taken' => ['nullable', 'string', 'max:2000'],
            'reported' => ['nullable', 'boolean'],
        ];
    }
}
