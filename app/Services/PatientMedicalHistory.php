<?php

namespace App\Services;

use App\Enums\Permission;
use App\Models\MedicalHistoryEntry;
use App\Models\MedicationOrder;
use App\Models\Patient;
use App\Models\PrescriptionItem;
use App\Models\User;
use App\Models\VaccineCourse;
use Illuminate\Support\Collection;

class PatientMedicalHistory
{
    /**
     * Entries recorded here, plus records linked from the modules the user can view.
     */
    public function records(Patient $patient, User $user): Collection
    {
        $records = MedicalHistoryEntry::where('patient_id', $patient->id)
            ->latest('id')->get()->map(fn ($entry) => [
                ...$entry->only(['section', 'name', 'date', 'status', 'severity', 'clinician', 'source', 'notes']),
                'id' => (string) $entry->id,
                'editable' => true,
            ])->toBase();

        if (filled($patient->allergy)) {
            $records->push($this->linked('profile', $patient->id, 'allergies', $patient->allergy));
        }

        if ($user->can(Permission::ViewConsultation)) {
            $consultations = $patient->consultations()->whereNotNull('diagnosis')
                ->get(['id', 'diagnosis', 'visit_id', 'note', 'created_at']);
            foreach ($consultations as $consultation) {
                if (filled($consultation->diagnosis)) {
                    $records->push($this->linked(
                        'consultation', $consultation->id, 'conditions', $consultation->diagnosis,
                        $consultation->created_at?->toDateString(), $consultation->note, $consultation->visit_id,
                    ));
                }
            }
        }

        $visitIds = $patient->visits()->select('id');
        $medicine = ['medicine' => fn ($query) => $query->withTrashed()->select('id', 'name', 'strength')];
        if ($user->can(Permission::ViewMedicationOrder)) {
            $orders = MedicationOrder::whereIn('visit_id', $visitIds)->with($medicine)->get();
            foreach ($orders as $order) {
                $records->push($this->linked(
                    'order', $order->id, 'medications', $this->medicineName($order),
                    ($order->starts_at ?? $order->created_at)?->toDateString(), $order->notes, $order->visit_id,
                    in_array($order->status, ['active', 'stopped', 'completed'], true) ? $order->status : 'recorded',
                ));
            }
        }

        if ($user->can(Permission::ViewPrescription)) {
            $items = PrescriptionItem::whereHas('prescription', fn ($query) => $query->whereIn('visit_id', $visitIds))
                ->with($medicine)->with('prescription:id,visit_id,created_at')->get();
            foreach ($items as $item) {
                $records->push($this->linked(
                    'prescription', $item->id, 'medications', $this->medicineName($item),
                    $item->prescription->created_at?->toDateString(), $item->notes, $item->prescription->visit_id,
                ));
            }
        }

        if ($user->can(Permission::ViewDispensing)) {
            $dispensings = $patient->medicineDispensings()->with($medicine)->get();
            foreach ($dispensings as $dispensing) {
                $records->push($this->linked(
                    'dispensing', $dispensing->id, 'medications', $this->medicineName($dispensing),
                    $dispensing->dispensed_at?->toDateString(), $dispensing->notes, $dispensing->visit_id,
                ));
            }
        }

        if ($user->can(Permission::ViewVaccination)) {
            $courses = VaccineCourse::where('patient_id', $patient->id)
                ->with(['doses' => fn ($query) => $query->whereNotNull('administered')])->get();
            foreach ($courses as $course) {
                foreach ($course->doses as $dose) {
                    $records->push($this->linked(
                        'vaccination', $dose->id, 'vaccinations', $course->name, $dose->administered, $dose->note,
                    ) + ['dose' => $dose->number]);
                }
            }
        }

        return $records->sortByDesc('date')->values();
    }

    private function medicineName($record): string
    {
        return $record->medicine
            ? trim($record->medicine->name.' '.$record->medicine->strength)
            : '#'.$record->medicine_id;
    }

    private function linked(
        string $source, int $id, string $section, string $name,
        ?string $date = null, ?string $notes = null, ?int $visitId = null,
        string $status = 'recorded',
    ): array {
        return [
            'id' => "$source-$id",
            'sourceId' => $id,
            'source' => $source,
            'section' => $section,
            'name' => $name,
            'date' => $date,
            'status' => $status,
            'notes' => $notes,
            'severity' => null,
            'clinician' => null,
            'visitId' => $visitId,
            'editable' => false,
        ];
    }
}
