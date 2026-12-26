<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUnitRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('units')->ignore($this->unit)],
            'description' => ['nullable', 'string'],
            'dosage_form_ids' => ['sometimes', 'array'],
            'dosage_form_ids.*' => ['integer', 'distinct', 'exists:dosage_forms,id'],
        ];
    }
}
