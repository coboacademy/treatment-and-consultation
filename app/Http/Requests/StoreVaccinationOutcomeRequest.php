<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVaccinationOutcomeRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'outcome' => ['required', 'string', 'in:no_dose,deferred,referred,completed'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
