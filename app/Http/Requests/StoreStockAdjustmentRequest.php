<?php

namespace App\Http\Requests;

use App\Enums\StockAdjustmentReason;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStockAdjustmentRequest extends FormRequest
{
    public function rules(): array
    {
        $reasons = $this->isAdding() ? StockAdjustmentReason::forAdding() : StockAdjustmentReason::cases();

        return [
            'direction' => ['required', Rule::in(['add', 'remove'])],
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999'],
            'reason' => ['required', Rule::enum(StockAdjustmentReason::class)->only($reasons)],
            'note' => [
                Rule::requiredIf($this->input('reason') === StockAdjustmentReason::Other->value),
                'nullable', 'string', 'max:255',
            ],
        ];
    }

    public function messages(): array
    {
        return ['note.required' => 'Enter a note when the reason is Other.'];
    }

    public function signedQuantity(): float
    {
        $quantity = (float) $this->validated('quantity');

        return $this->isAdding() ? $quantity : -$quantity;
    }

    private function isAdding(): bool
    {
        return $this->input('direction') === 'add';
    }
}
