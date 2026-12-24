<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesAppointment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAppointmentRequest extends FormRequest
{
    use ValidatesAppointment;

    public function rules(): array
    {
        return [
            'patient_id' => ['required', 'integer', Rule::exists('patients', 'id')->withoutTrashed()],
            ...$this->appointmentRules(),
        ];
    }
}
