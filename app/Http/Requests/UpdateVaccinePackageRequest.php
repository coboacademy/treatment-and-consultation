<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVaccinePackageRequest extends FormRequest
{
    public function rules(): array
    {
        $package = $this->route('package');

        return [
            'name' => [
                'required',
                'string',
                'min:2',
                'max:255',
                Rule::unique('vaccine_packages', 'name')->ignore($package?->id),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'price' => ['required', 'numeric', 'min:0'],
            'validity_days' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'is_active' => ['nullable', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.vaccine_id' => ['required', 'integer', 'exists:vaccines,id', 'distinct'],
            'items.*.doses' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }
}
