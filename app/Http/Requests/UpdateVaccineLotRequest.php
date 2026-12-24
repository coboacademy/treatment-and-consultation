<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVaccineLotRequest extends FormRequest
{
    public function rules(): array
    {
        $lot = $this->route('lot');

        return [
            'vaccine_id' => ['required', 'exists:vaccines,id'],
            'lot_number' => [
                'required',
                'string',
                'max:100',
                Rule::unique('vaccine_lots')
                    ->where('vaccine_id', $this->input('vaccine_id'))
                    ->ignore($lot?->id),
            ],
            'expiry_date' => ['required', 'date'],
            'received_quantity' => [
                'bail',
                'required',
                'integer',
                'min:1',
                function (string $attribute, mixed $value, Closure $fail) use ($lot) {
                    if ((int) $value < $lot->used_quantity) {
                        $fail('Received quantity cannot be less than the quantity already used.');
                    }
                },
            ],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'received_at' => ['nullable', 'date'],
            'is_active' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
