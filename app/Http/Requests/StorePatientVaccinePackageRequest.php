<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePatientVaccinePackageRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_package_id' => ['required', 'exists:vaccine_packages,id'],
            'purchase_visit_id' => ['nullable', Rule::exists('visits', 'id')->where('patient_id', $this->route('patient')->id)],
            'amount_paid' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
