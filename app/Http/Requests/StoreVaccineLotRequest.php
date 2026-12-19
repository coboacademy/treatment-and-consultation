<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVaccineLotRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_id' => ['required', 'exists:vaccines,id'],
            'lot_number' => [
                'required',
                'string',
                'max:100',
                Rule::unique('vaccine_lots')->where('vaccine_id', $this->input('vaccine_id')),
            ],
            'expiry_date' => ['required', 'date', 'after_or_equal:today'],
            'received_quantity' => ['required', 'integer', 'min:1'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'received_at' => ['nullable', 'date'],
            'is_active' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
