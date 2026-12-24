<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePurchaseRequest extends FormRequest
{
    private const MAX_QUANTITY = 999999;

    public function rules(): array
    {
        $today = now(config('app.clinic_timezone'))->toDateString();

        return [
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'received_date' => ['required', 'date_format:Y-m-d', "before_or_equal:{$today}"],
            'invoice_number' => [
                'nullable', 'string', 'max:100',
                Rule::unique('purchases')
                    ->where('supplier_id', $this->integer('supplier_id'))
                    ->whereNull('voided_at'),
            ],
            'notes' => ['nullable', 'string', 'max:1000'],
            'lines' => ['required', 'array', 'list', 'min:1'],
            'lines.*.medicine_id' => ['required', 'integer', Rule::exists('medicines', 'id')->withoutTrashed()],
            'lines.*.packs' => ['required', 'integer', 'min:1', 'max:'.self::MAX_QUANTITY],
            'lines.*.units_per_pack' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:'.self::MAX_QUANTITY],
            'lines.*.cost_per_pack' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999'],
            'lines.*.expiry_date' => ['required', 'date_format:Y-m-d'],
            'lines.*.batch_number' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'received_date.before_or_equal' => 'The received date cannot be in the future.',
            'invoice_number.unique' => 'This invoice number is already recorded for this supplier.',
            'lines.required' => 'Add at least one medicine.',
        ];
    }

    public function attributes(): array
    {
        return [
            'supplier_id' => 'supplier',
            'lines.*.medicine_id' => 'medicine',
            'lines.*.packs' => 'packs',
            'lines.*.units_per_pack' => 'units per pack',
            'lines.*.cost_per_pack' => 'cost per pack',
            'lines.*.expiry_date' => 'expiry date',
            'lines.*.batch_number' => 'batch number',
        ];
    }

    /** @return list<callable(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                foreach ($this->input('lines') as $index => $line) {
                    if ($line['packs'] * $line['units_per_pack'] > self::MAX_QUANTITY) {
                        $validator->errors()->add("lines.$index.packs", 'The quantity cannot be more than 999,999.');
                    }
                }
            },
        ];
    }
}
