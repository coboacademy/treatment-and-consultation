<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateVisitBillingRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_status' => ['nullable', 'string', 'in:Unpaid,Partial,Paid'],
        ];
    }
}
