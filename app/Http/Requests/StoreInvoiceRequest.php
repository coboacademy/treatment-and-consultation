<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInvoiceRequest extends FormRequest
{
    public function rules(): array
    {
        $hasDiscount = (float) $this->input('discount') > 0;

        return [
            'charge_ids' => ['required', 'array', 'list'],
            'charge_ids.*' => ['required', 'integer', 'distinct'],
            'discount' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'discount_reason' => [Rule::requiredIf($hasDiscount), 'nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'charge_ids.required' => 'Select at least one charge.',
            'discount_reason.required' => 'Enter a reason for the discount.',
        ];
    }
}
