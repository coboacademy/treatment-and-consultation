<?php

namespace App\Http\Requests\Concerns;

use App\Enums\AppointmentType;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Validation\Rule;

trait ValidatesAppointment
{
    /** @return array<string, list<mixed>> */
    protected function appointmentRules(?Appointment $appointment = null, bool $canKeepDate = false): array
    {
        $isDateKept = $canKeepDate
            && $this->input('appointment_date') === $appointment?->appointment_date->toDateString();

        return [
            'doctor_id' => ['nullable', 'integer', Rule::in([
                ...User::query()->doctors()->pluck('id'),
                ...($appointment?->doctor_id ? [$appointment->doctor_id] : []),
            ])],
            'appointment_date' => [
                'required',
                'date_format:Y-m-d',
                ...($isDateKept ? [] : ['after_or_equal:'.Appointment::today()]),
            ],
            'appointment_time' => ['required', 'date_format:H:i'],
            'type' => ['required', Rule::enum(AppointmentType::class)],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'appointment_date.after_or_equal' => 'The appointment date cannot be in the past.',
            'doctor_id.in' => 'Choose an active doctor.',
        ];
    }

    public function attributes(): array
    {
        return [
            'patient_id' => 'patient',
            'doctor_id' => 'doctor',
        ];
    }
}
