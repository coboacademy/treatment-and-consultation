<?php

namespace App\Http\Requests\Concerns;

use App\Models\Medicine;
use Illuminate\Validation\Rule;

trait ValidatesMedicinePayload
{
    /** @return array<string, list<mixed>> */
    protected function medicineRules(?Medicine $medicine = null): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('medicines')
                    ->where('strength', $this->input('strength'))
                    ->where('dosage_form', $this->input('dosage_form'))
                    ->ignore($medicine),
            ],
            'strength' => ['nullable', 'string', 'max:255'],
            'dosage_form' => ['required', 'string', 'max:255', 'exists:dosage_forms,name'],
            'unit_id' => ['required', 'integer', 'exists:units,id'],
            'unit_price' => ['required', 'numeric', 'min:0'],
            'low_stock_at' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:999999'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'A medicine with this name, strength and dosage form already exists.',
        ];
    }
}
