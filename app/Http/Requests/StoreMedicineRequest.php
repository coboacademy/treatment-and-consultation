<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesMedicinePayload;
use Illuminate\Foundation\Http\FormRequest;

class StoreMedicineRequest extends FormRequest
{
    use ValidatesMedicinePayload;

    public function rules(): array
    {
        return $this->medicineRules();
    }
}
