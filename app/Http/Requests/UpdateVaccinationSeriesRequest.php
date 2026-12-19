<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateVaccinationSeriesRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', 'in:active,completed,interrupted,invalid'],
            'protocol_note' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
