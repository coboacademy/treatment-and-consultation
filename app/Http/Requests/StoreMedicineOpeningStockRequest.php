<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMedicineOpeningStockRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999'],
            'expiry_date' => ['required', 'date_format:Y-m-d'],
            'batch_number' => ['nullable', 'string', 'max:100'],
            'unit_cost' => ['nullable', 'numeric', 'decimal:0,4', 'min:0', 'max:999999'],
        ];
    }
}
