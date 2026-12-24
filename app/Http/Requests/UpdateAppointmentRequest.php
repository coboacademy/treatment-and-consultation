<?php

namespace App\Http\Requests;

use App\Enums\AppointmentStatus;
use App\Http\Requests\Concerns\ValidatesAppointment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;

class UpdateAppointmentRequest extends FormRequest
{
    use ValidatesAppointment;

    public function rules(): array
    {
        $appointment = $this->route('appointment');
        $rules = $this->appointmentRules($appointment, canKeepDate: true);

        return $appointment->status === AppointmentStatus::Scheduled
            ? $rules
            : Arr::only($rules, 'notes');
    }
}
