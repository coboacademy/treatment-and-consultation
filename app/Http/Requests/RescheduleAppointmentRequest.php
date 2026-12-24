<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesAppointment;
use Illuminate\Foundation\Http\FormRequest;

class RescheduleAppointmentRequest extends FormRequest
{
    use ValidatesAppointment;

    public function rules(): array
    {
        return $this->appointmentRules($this->route('appointment'));
    }
}
