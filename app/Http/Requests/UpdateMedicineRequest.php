<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesMedicinePayload;
use Illuminate\Foundation\Http\FormRequest;

class UpdateMedicineRequest extends FormRequest
{
    use ValidatesMedicinePayload;

    public function rules(): array
    {
        return $this->medicineRules($this->route('medicine'));
    }
}
