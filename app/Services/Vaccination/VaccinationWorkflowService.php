<?php

namespace App\Services\Vaccination;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\PatientVaccination;
use App\Models\VaccinationAdverseEvent;
use App\Models\VaccinationScreening;
use App\Models\VaccinationSeries;
use App\Models\VaccinationVisitOutcome;
use App\Models\Vaccine;
use App\Models\VaccineLot;
use App\Models\Visit;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccinationWorkflowService
{
    public function __construct(
        private readonly VaccinationStatusService $statusService,
        private readonly VaccineInventoryService $inventoryService,
        private readonly VaccinePackageService $packageService,
    ) {}

    public function startSeries(Patient $patient, Vaccine $vaccine, ?int $userId = null): VaccinationSeries
    {
        $existing = $this->statusService->activeSeries($patient, $vaccine);

        if ($existing) {
            return $existing;
        }

        return VaccinationSeries::create([
            'patient_id' => $patient->id,
            'vaccine_id' => $vaccine->id,
            'status' => 'active',
            'started_at' => now(),
            'created_by' => $userId,
        ]);
    }

    public function recordExternalDose(
        Patient $patient,
        Vaccine $vaccine,
        array $data,
        ?int $userId = null,
    ): PatientVaccination {
        return DB::transaction(function () use ($patient, $vaccine, $data, $userId) {
            $series = $this->statusService->activeSeries($patient, $vaccine)
                ?? $this->startSeries($patient, $vaccine, $userId);

            $status = $this->statusService->for($patient, $vaccine, $series);
            $doseNumber = (int) $data['dose_number'];

            if ($status['total_doses'] > 0 && $doseNumber > $status['total_doses']) {
                throw ValidationException::withMessages([
                    'dose_number' => "The dose number must not be greater than {$status['total_doses']}.",
                ]);
            }

            $exists = $patient->vaccinations()
                ->where('vaccine_id', $vaccine->id)
                ->where('series_id', $series->id)
                ->where('dose_number', $doseNumber)
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages([
                    'dose_number' => "Dose {$doseNumber} has already been recorded for this vaccine.",
                ]);
            }

            $vaccination = $patient->vaccinations()->create([
                'series_id' => $series->id,
                'visit_id' => $data['visit_id'] ?? null,
                'vaccine_id' => $vaccine->id,
                'dose_number' => $doseNumber,
                'source' => 'external',
                'source_facility' => $data['source_facility'] ?? null,
                'fee' => 0,
                'covered_by_package' => false,
                'administered_date' => $data['administered_date'],
                'notes' => $data['notes'] ?? null,
                'administered_by' => $userId,
            ]);

            $this->scheduleNextDose($patient, $vaccine, $series);

            return $vaccination;
        });
    }

    public function screen(
        Patient $patient,
        Vaccine $vaccine,
        ?Visit $visit,
        array $data,
        ?int $userId = null,
    ): VaccinationScreening {
        return VaccinationScreening::create([
            'patient_id' => $patient->id,
            'visit_id' => $visit?->id,
            'vaccine_id' => $vaccine->id,
            'responses' => $data['responses'] ?? [],
            'consent_given' => (bool) ($data['consent_given'] ?? false),
            'eligible' => (bool) ($data['eligible'] ?? false),
            'outcome' => $data['outcome'] ?? 'eligible',
            'reason' => $data['reason'] ?? null,
            'screened_by' => $userId,
        ]);
    }

    public function administer(
        Visit $visit,
        Patient $patient,
        Vaccine $vaccine,
        VaccinationSeries $series,
        ?VaccinationScreening $screening,
        array $data,
        bool $usePackage,
        ?int $userId = null,
    ): array {
        return DB::transaction(function () use ($visit, $patient, $vaccine, $series, $screening, $data, $usePackage, $userId) {
            if ($visit->patient_id !== $patient->id || $visit->status !== 'active') {
                throw ValidationException::withMessages([
                    'visit_id' => 'A vaccination dose can only be recorded on an active visit for this patient.',
                ]);
            }

            if (! $screening
                || $screening->patient_id !== $patient->id
                || $screening->vaccine_id !== $vaccine->id
                || $screening->outcome !== 'eligible'
                || ! $screening->consent_given) {
                throw ValidationException::withMessages([
                    'screening_id' => 'The patient must be screened, eligible, and consent before vaccination.',
                ]);
            }

            $currentStatus = $this->statusService->for($patient, $vaccine, $series);
            $doseNumber = (int) $data['dose_number'];

            if ($currentStatus['total_doses'] > 0 && $doseNumber > $currentStatus['total_doses']) {
                throw ValidationException::withMessages([
                    'dose_number' => "The dose number must not be greater than {$currentStatus['total_doses']}.",
                ]);
            }

            $alreadyRecorded = $patient->vaccinations()
                ->where('vaccine_id', $vaccine->id)
                ->where('series_id', $series->id)
                ->where('dose_number', $doseNumber)
                ->exists();

            if ($alreadyRecorded) {
                throw ValidationException::withMessages([
                    'dose_number' => "Dose {$doseNumber} has already been recorded for this vaccine.",
                ]);
            }

            $lot = VaccineLot::query()->findOrFail($data['vaccine_lot_id']);

            if ($lot->vaccine_id !== $vaccine->id) {
                throw ValidationException::withMessages([
                    'vaccine_lot_id' => 'The selected lot does not belong to this vaccine.',
                ]);
            }

            $this->inventoryService->deduct($lot, 1);

            $coverage = $this->packageService->activeCoverage($patient, $vaccine);
            $coveredByPackage = $usePackage && $coverage !== null;

            if ($usePackage && ! $coverage) {
                throw ValidationException::withMessages([
                    'package' => 'No active package with remaining doses covers this vaccine.',
                ]);
            }

            $vaccination = $patient->vaccinations()->create([
                'series_id' => $series->id,
                'visit_id' => $visit->id,
                'vaccine_lot_id' => $lot->id,
                'screening_id' => $screening->id,
                'vaccine_id' => $vaccine->id,
                'dose_number' => (int) $data['dose_number'],
                'source' => 'clinic',
                'fee' => $coveredByPackage ? 0 : (float) ($data['fee'] ?? 0),
                'covered_by_package' => $coveredByPackage,
                'administered_date' => $data['administered_date'],
                'notes' => $data['notes'] ?? null,
                'administered_by' => $userId,
            ]);

            if ($coveredByPackage) {
                $this->packageService->redeem($coverage['item'], $vaccination, $userId);
            }

            $status = $this->statusService->for($patient, $vaccine, $series);

            if ($status['status'] === 'complete' && $series->status === 'active') {
                $series->update([
                    'status' => 'completed',
                    'closed_at' => now(),
                ]);
                $status = $this->statusService->for($patient, $vaccine, $series->refresh());
            }

            $appointment = $status['status'] !== 'complete'
                ? $this->scheduleNextDose($patient, $vaccine, $series, $status)
                : null;

            return [
                'vaccination' => $vaccination,
                'status' => $status,
                'appointment' => $appointment,
                'covered_by_package' => $coveredByPackage,
            ];
        });
    }

    public function recordOutcome(Visit $visit, Patient $patient, array $data, ?int $userId = null): VaccinationVisitOutcome
    {
        return VaccinationVisitOutcome::updateOrCreate(
            ['visit_id' => $visit->id],
            [
                'patient_id' => $patient->id,
                'outcome' => $data['outcome'] ?? 'no_dose',
                'fee' => (float) ($data['fee'] ?? 0),
                'reason' => $data['reason'] ?? null,
                'notes' => $data['notes'] ?? null,
                'recorded_by' => $userId,
            ],
        );
    }

    public function recordAdverseEvent(
        Patient $patient,
        ?Visit $visit,
        ?PatientVaccination $vaccination,
        array $data,
        ?int $userId = null,
    ): VaccinationAdverseEvent {
        return VaccinationAdverseEvent::create([
            'patient_id' => $patient->id,
            'visit_id' => $visit?->id,
            'patient_vaccination_id' => $vaccination?->id,
            'vaccine_id' => $vaccination?->vaccine_id ?? ($data['vaccine_id'] ?? null),
            'reaction' => $data['reaction'],
            'severity' => $data['severity'] ?? 'mild',
            'action_taken' => $data['action_taken'] ?? null,
            'reported' => (bool) ($data['reported'] ?? false),
            'reported_at' => ($data['reported'] ?? false) ? now() : null,
            'recorded_by' => $userId,
        ]);
    }

    public function updateSeriesStatus(
        VaccinationSeries $series,
        string $status,
        ?string $protocolNote = null,
    ): VaccinationSeries {
        $series->update([
            'status' => $status,
            'protocol_note' => $protocolNote,
            'closed_at' => $status === 'active' ? null : now(),
        ]);

        return $series->refresh();
    }

    private function scheduleNextDose(
        Patient $patient,
        Vaccine $vaccine,
        VaccinationSeries $series,
        ?array $status = null,
    ): ?Appointment {
        $status ??= $this->statusService->for($patient, $vaccine, $series);

        if (! $status['next_dose_number'] || ! $status['next_dose_due_date']) {
            return null;
        }

        $hasAppointment = Appointment::query()
            ->where('patient_id', $patient->id)
            ->where('appointment_date', $status['next_dose_due_date'])
            ->where('type', 'vaccination')
            ->where('status', 'scheduled')
            ->exists();

        if ($hasAppointment) {
            return null;
        }

        return Appointment::create([
            'patient_id' => $patient->id,
            'appointment_date' => $status['next_dose_due_date'],
            'type' => 'vaccination',
            'notes' => "{$vaccine->name} Dose {$status['next_dose_number']} follow-up",
            'created_by' => auth()->id(),
        ]);
    }
}
