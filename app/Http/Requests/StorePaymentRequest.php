<?php

namespace App\Http\Requests;

use App\Enums\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentRequest extends FormRequest
{
    public function rules(): array
    {
        $today = now(config('app.clinic_timezone'))->toDateString();

        return [
            'amount' => ['required', 'numeric', 'decimal:0,2', 'gt:0'],
            'method' => ['required', Rule::enum(PaymentMethod::class)],
            'date' => ['required', 'date_format:Y-m-d', "before_or_equal:{$today}"],
        ];
    }

    public function messages(): array
    {
        return [
            'date.before_or_equal' => 'The payment date cannot be in the future.',
        ];
    }
}
