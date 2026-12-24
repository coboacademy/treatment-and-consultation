<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVaccineCourseRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'vaccine_id' => ['required', 'integer', 'exists:vaccines,id'],
            'schedule_type' => ['required', 'in:standard,custom'],
            'route' => ['nullable', 'string', 'max:50'],
            'dates' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'dates.*' => ['required', 'date_format:Y-m-d'],
        ];
    }
}
