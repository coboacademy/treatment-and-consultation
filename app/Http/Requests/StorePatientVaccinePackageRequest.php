<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePatientVaccinePackageRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_package_id' => ['required', 'exists:vaccine_packages,id'],
            'purchase_visit_id' => ['nullable', 'exists:visits,id'],
            'amount_paid' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
