<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVaccinationScreeningRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_id' => ['required', 'exists:vaccines,id'],
            'visit_id' => ['nullable', 'exists:visits,id'],
            'responses' => ['nullable', 'array'],
            'consent_given' => ['required', 'boolean'],
            'eligible' => ['required', 'boolean'],
            'outcome' => ['required', 'string', 'in:eligible,deferred,referred'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
