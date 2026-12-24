<?php

namespace App\Http\Requests;

use App\Models\ParaClinicRequest;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateParaClinicStatusRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(array_keys(ParaClinicRequest::STATUS_TRANSITIONS))],
        ];
    }
}
