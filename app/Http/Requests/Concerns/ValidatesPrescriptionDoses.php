<?php

namespace App\Http\Requests\Concerns;

use Illuminate\Validation\Validator;

trait ValidatesPrescriptionDoses
{
    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            foreach ($this->input('items') as $index => $item) {
                $slots = ['morning', 'afternoon', 'evening', 'night'];
                $hasDose = array_any($slots, fn ($slot) => (float) ($item[$slot] ?? 0) > 0);

                if (! $hasDose) {
                    $validator->errors()->add("items.{$index}.morning", 'Enter at least one positive dose.');
                }
            }
        }];
    }
}
