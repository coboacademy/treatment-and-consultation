<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AppointmentService
{
    private const SLOT_COLUMNS = ['appointment_date', 'appointment_time', 'doctor_id', 'status'];

    /** @param  array<string, mixed>  $data */
    public function book(array $data, User $user): void
    {
        $this->save(new Appointment([
            'status' => AppointmentStatus::Scheduled,
            'created_by' => $user->id,
        ]), $data);
    }

    /** @param  array<string, mixed>  $data */
    public function reschedule(Appointment $appointment, array $data): void
    {
        $this->save($appointment, [
            ...$data,
            'status' => AppointmentStatus::Scheduled,
            'cancel_reason' => null,
        ]);
    }

    /** @param  array<string, mixed>  $data */
    public function save(Appointment $appointment, array $data): void
    {
        DB::transaction(function () use ($appointment, $data) {
            $appointment->fill($data);
            $isSlotChanged = $appointment->isDirty(self::SLOT_COLUMNS);
            $appointment->save();

            if ($isSlotChanged && $appointment->status === AppointmentStatus::Scheduled) {
                $this->ensureSlotIsFree($appointment);
            }
        });
    }

    public function arrive(Appointment $appointment, User $user): bool
    {
        return DB::transaction(function () use ($appointment, $user) {
            $isArrived = $this->scheduled($appointment)
                ->whereDate('appointment_date', Appointment::today())
                ->update(['status' => AppointmentStatus::Arrived]) === 1;

            if (! $isArrived) {
                return false;
            }

            $appointment->refresh();

            if ($appointment->type->startsVisit()) {
                $visit = $appointment->patient->visits()->where('status', 'active')->first()
                    ?? $appointment->patient->startVisit($user);

                $appointment->update(['visit_id' => $visit->id]);
            }

            return true;
        });
    }

    public function cancel(Appointment $appointment, ?string $reason): bool
    {
        return $this->scheduled($appointment)->update([
            'status' => AppointmentStatus::Cancelled,
            'cancel_reason' => $reason,
        ]) === 1;
    }

    public function markNoShow(Appointment $appointment): bool
    {
        return $this->scheduled($appointment)
            ->whereDate('appointment_date', '<=', Appointment::today())
            ->update(['status' => AppointmentStatus::NoShow]) === 1;
    }

    public function delete(Appointment $appointment): bool
    {
        return $this->scheduled($appointment)->delete() === 1;
    }

    /** @return Builder<Appointment> */
    private function scheduled(Appointment $appointment): Builder
    {
        return Appointment::query()
            ->whereKey($appointment->id)
            ->where('status', AppointmentStatus::Scheduled);
    }

    private function ensureSlotIsFree(Appointment $appointment): void
    {
        $sameTime = Appointment::query()
            ->whereKeyNot($appointment->id)
            ->whereHas('patient')
            ->where('status', AppointmentStatus::Scheduled)
            ->whereDate('appointment_date', $appointment->appointment_date->toDateString())
            ->where('appointment_time', $appointment->appointment_time);

        if ((clone $sameTime)->where('patient_id', $appointment->patient_id)->exists()) {
            throw ValidationException::withMessages([
                'appointment_time' => 'This patient already has an appointment at this time.',
            ]);
        }

        if ($appointment->doctor_id && $sameTime->where('doctor_id', $appointment->doctor_id)->exists()) {
            throw ValidationException::withMessages([
                'appointment_time' => 'This doctor already has an appointment at this time.',
            ]);
        }
    }
}
