<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMedicineStockRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'change' => ['required', 'numeric', 'decimal:0,2', 'not_in:0', 'between:-999999,999999'],
        ];
    }

    public function messages(): array
    {
        return [
            'change.not_in' => 'Enter a quantity other than 0.',
        ];
    }
}
