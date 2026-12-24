<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\Consultation;
use App\Models\MedicationOrder;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\PatientSurveillance;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\Visit;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VisitController extends Controller
{
    private const ACTIVE_VISIT_ERROR = 'This patient already has an active visit. Close it before starting a new one.';

    public function store(Patient $patient): RedirectResponse
    {
        if ($patient->visits()->where('status', 'active')->exists()) {
            return back()->with('error', self::ACTIVE_VISIT_ERROR);
        }

        try {
            $visit = DB::transaction(fn () => $patient->visits()->create([
                'type' => 'OPD',
                'status' => 'active',
                'created_by' => auth()->id(),
            ]));
        } catch (QueryException $exception) {
            if (str_contains($exception->getMessage(), 'visits_one_active_per_patient')) {
                return back()->with('error', self::ACTIVE_VISIT_ERROR);
            }

            throw $exception;
        }

        return redirect()->route('patients.show', [
            'patient' => $patient,
            'visit' => $visit->id,
        ])->with('success', 'Visit started successfully');
    }

    public function show(Request $request, Visit $visit): Response
    {
        $user = $request->user();
        $canViewConsultations = $user->can(Permission::ViewConsultation);
        $canViewMedicationOrders = $user->can(Permission::ViewMedicationOrder);
        $canViewPrescriptions = $user->can(Permission::ViewPrescription);
        $canViewSurveillance = $user->can(Permission::ViewSurveillance);
        $canViewParaClinicRequests = $user->can(Permission::ViewParaClinicRequest);

        $visit->load([
            'patient',
            'createdBy',
            ...($canViewConsultations ? ['consultations.createdBy'] : []),
            ...($canViewMedicationOrders ? [
                'medicationOrders.medicine',
                'medicationOrders.route',
                'medicationOrders.createdBy',
            ] : []),
            ...($canViewPrescriptions ? [
                'prescriptions.items.medicine',
                'prescriptions.items.route',
                'prescriptions.items.unit',
                'prescriptions.createdBy',
            ] : []),
            ...($canViewSurveillance ? ['surveillance.createdBy'] : []),
            ...($canViewParaClinicRequests ? ['paraClinicRequests.tests'] : []),
        ]);

        return Inertia::render('visits/show', [
            'visit' => [
                'id' => $visit->id,
                'patient_id' => $visit->patient_id,
                'type' => $visit->type,
                'status' => $visit->status,
                'visit_date' => $visit->created_at,
                'created_by' => $visit->createdBy?->name,
                'created_at' => $visit->created_at,
                'updated_at' => $visit->updated_at,
                'closed_at' => $visit->closed_at,
            ],
            'patient' => [
                'id' => $visit->patient->id,
                'khmer_first_name' => $visit->patient->khmer_first_name,
                'khmer_last_name' => $visit->patient->khmer_last_name,
                'first_name' => $visit->patient->first_name,
                'last_name' => $visit->patient->last_name,
                'phone_number' => $visit->patient->phone_number,
                'gender' => $visit->patient->gender,
            ],
            'consultations' => $canViewConsultations ? $this->getConsultations($visit) : [],
            'medicationOrders' => $canViewMedicationOrders ? $this->getMedicationOrders($visit) : [],
            'prescriptions' => $canViewPrescriptions ? $this->getPrescriptions($visit) : [],
            'surveillance' => $canViewSurveillance ? $this->getSurveillance($visit) : [],
            'paraclinicRequests' => $canViewParaClinicRequests ? $this->getParaClinicRequests($visit) : [],
        ]);
    }

    public function admit(Visit $visit): RedirectResponse
    {
        abort_if($visit->status !== 'active', 403, 'Can only admit an active visit.');
        abort_if($visit->type === 'IPD', 403, 'Already admitted.');

        $visit->update(['type' => 'IPD']);

        return back()->with('success', 'Patient admitted to IPD successfully');
    }

    public function close(Visit $visit): RedirectResponse
    {
        abort_if($visit->status !== 'active', 403, 'Visit is already closed.');

        $visit->update([
            'status' => 'closed',
            'closed_at' => now(),
        ]);

        return back()->with('success', 'Visit closed successfully');
    }

    private function getConsultations(Visit $visit): Collection
    {
        return $visit->consultations->map(fn (Consultation $consultation) => [
            'id' => $consultation->id,
            'chief_complaint' => $consultation->chief_complaint,
            'diagnosis' => $consultation->diagnosis,
            'fee' => (float) $consultation->fee,
            'created_by' => $consultation->createdBy?->name,
            'created_at' => $consultation->created_at,
        ]);
    }

    private function getMedicationOrders(Visit $visit): Collection
    {
        return $visit->medicationOrders->map(fn (MedicationOrder $order) => [
            'id' => $order->id,
            'medicine' => $order->medicine?->label,
            'route' => $order->route ? ['id' => $order->route->id, 'name' => $order->route->name] : null,
            'dosage' => (float) $order->dosage,
            'unit' => $order->unit,
            'interval' => $order->interval,
            'duration' => $order->duration,
            'cycle_no' => $order->cycle_no,
            'status' => $order->status,
            'created_by' => $order->createdBy?->name,
            'created_at' => $order->created_at,
        ]);
    }

    private function getPrescriptions(Visit $visit): Collection
    {
        return $visit->prescriptions->map(fn (Prescription $prescription) => [
            'id' => $prescription->id,
            'notes' => $prescription->notes,
            'created_by' => $prescription->createdBy?->name,
            'created_at' => $prescription->created_at,
            'items' => $prescription->items->map(fn (PrescriptionItem $item) => [
                'id' => $item->id,
                'medicine' => $item->medicine?->label,
                'route' => $item->route ? ['id' => $item->route->id, 'name' => $item->route->name] : null,
                'unit' => $item->unit?->name,
                'morning' => $item->morning !== null ? (float) $item->morning : null,
                'afternoon' => $item->afternoon !== null ? (float) $item->afternoon : null,
                'evening' => $item->evening !== null ? (float) $item->evening : null,
                'night' => $item->night !== null ? (float) $item->night : null,
                'number_of_day' => $item->number_of_day,
                'quantity' => $item->quantity ? (float) $item->quantity : null,
                'notes' => $item->notes,
            ])->values(),
        ]);
    }

    private function getSurveillance(Visit $visit): Collection
    {
        return $visit->surveillance->map(fn (PatientSurveillance $record) => [
            'id' => $record->id,
            'systolic' => $record->systolic,
            'diastolic' => $record->diastolic,
            'pulse' => $record->pulse,
            'temperature' => (float) $record->temperature,
            'rr' => $record->rr,
            'spo2' => $record->spo2,
            'o2_supply' => $record->o2_supply,
            'note' => $record->note,
            'created_by' => $record->createdBy?->name,
            'created_at' => $record->created_at,
        ]);
    }

    private function getParaClinicRequests(Visit $visit): Collection
    {
        return $visit->paraClinicRequests->map(fn (ParaClinicRequest $paraClinicRequest) => [
            'id' => $paraClinicRequest->id,
            'request_number' => $paraClinicRequest->request_number,
            'status' => $paraClinicRequest->status,
            'tests_count' => $paraClinicRequest->tests->count(),
            'created_at' => $paraClinicRequest->created_at,
        ]);
    }
}
