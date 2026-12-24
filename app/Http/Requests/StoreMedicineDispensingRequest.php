<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMedicineDispensingRequest extends FormRequest
{
    public function rules(): array
    {
        $patientId = $this->route('patient')?->id;

        return [
            'visit_id' => [
                'required',
                'integer',
                Rule::exists('visits', 'id')->where(
                    fn ($query) => $query->where('patient_id', $patientId)
                ),
            ],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.medicine_id' => ['required', 'integer', 'exists:medicines,id'],
            'items.*.unit_id' => ['nullable', 'integer', 'exists:units,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01', 'max:999999'],
        ];
    }
}
