<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Helpers\GazetteerHelper;
use App\Http\Requests\StorePatientAttachmentRequest;
use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\MedicalHistoryEntry;
use App\Models\MedicationAdministration;
use App\Models\MedicationOrder;
use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\MedicineDispensing;
use App\Models\MedicineInstruction;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\PatientAttachment;
use App\Models\PatientSurveillance;
use App\Models\PrescriptionItem;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\Visit;
use App\Services\BillingService;
use App\Services\PatientMedicalHistory;
use App\Services\Vaccination\VaccinationStatusService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PatientController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        $visitedToday = $request->boolean('visitedToday') && $request->user()->can(Permission::ViewVisit);

        return Inertia::render('patients/index', [
            'visitedToday' => $visitedToday,
            'patients' => Patient::query()
                ->latest()
                ->orderByDesc('id')
                ->when($visitedToday, fn ($query) => $query->withVisitStartedOn(now(config('app.clinic_timezone'))))
                ->when($search, fn ($query) => $query->where(fn ($query) => $query
                    ->where('khmer_first_name', 'like', "%{$search}%")
                    ->orWhere('khmer_last_name', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%")))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StorePatientRequest $request): RedirectResponse
    {
        Patient::create($request->validated());

        return redirect()->route('patients.index')
            ->with('success', 'Patient created successfully');
    }

    public function show(Request $request, Patient $patient, VaccinationStatusService $schedules): Response
    {
        $this->setAddressParts($patient);

        $user = $request->user();
        $canViewVisits = $user->can(Permission::ViewVisit);

        $allVisits = $canViewVisits
            ? $patient->visits()->with('createdBy')->latest()->orderByDesc('id')->get()
            : collect();

        $selectedVisit = $allVisits->firstWhere('id', $request->integer('visit'))
            ?? $allVisits->firstWhere('status', 'active')
            ?? $allVisits->first();

        $latestWeight = $user->can(Permission::ViewConsultation)
            ? $patient->consultations()->whereNotNull('weight')->latest()->value('weight')
            : null;

        return Inertia::render('patients/show', [
            'patient' => $patient,
            'activeAllergies' => fn () => MedicalHistoryEntry::where('patient_id', $patient->id)
                ->where('section', 'allergies')->where('status', 'active')->pluck('name'),
            'selectedVisit' => $selectedVisit,
            'allVisits' => $allVisits,
            'latestWeight' => $latestWeight ? (float) $latestWeight : null,
            ...($user->can(Permission::ViewMedicalHistory) ? [
                'medicalHistory' => Inertia::defer(fn () => app(PatientMedicalHistory::class)->records($patient, $user), 'history'),
            ] : []),
            ...($canViewVisits ? [
                'activeVisits' => Inertia::defer(fn () => $this->getActiveVisits($patient)),
            ] : []),
            ...($user->can(Permission::ViewConsultation) ? [
                'consultations' => Inertia::defer(fn () => $this->getConsultations($request, $patient, $selectedVisit)),
            ] : []),
            'consultationDiagnoses' => Inertia::defer(fn () => $selectedVisit && $user->can(Permission::ViewConsultation)
                ? $this->getConsultationDiagnoses($selectedVisit)
                : []),
            ...($user->can(Permission::ViewSurveillance) ? [
                'surveillance' => Inertia::defer(fn () => $this->getSurveillance($request, $patient, $selectedVisit)),
            ] : []),
            ...($user->can(Permission::ViewParaClinicRequest) ? [
                'paraClinicRequests' => Inertia::defer(fn () => $this->getParaClinicRequests($request, $patient, $selectedVisit)),
            ] : []),
            ...($user->can(Permission::ViewMedicationOrder) ? [
                'medicationOrders' => Inertia::defer(fn () => $this->getMedicationOrders($request, $selectedVisit)),
            ] : []),
            ...($user->can(Permission::ViewPrescription) ? [
                'prescription' => Inertia::defer(fn () => $this->getPrescription($selectedVisit)),
            ] : []),
            ...($user->can(Permission::ViewDispensing) ? [
                'dispensings' => Inertia::defer(fn () => $this->getDispensings($request, $patient, $selectedVisit)),
            ] : []),
            ...($user->canAny([Permission::ViewMedicationOrder, Permission::ViewPrescription, Permission::ViewDispensing]) ? [
                'medicines' => Inertia::defer(fn () => $this->getMedicines()),
                'units' => Inertia::defer(fn () => Unit::with('dosageForms:id,name')->orderBy('name')->get(['id', 'name'])),
                'medicineInstructions' => Inertia::defer(fn () => MedicineInstruction::orderBy('name')->get(['id', 'name'])),
            ] : []),
            ...($user->canAny([Permission::ViewMedicationOrder, Permission::ViewPrescription, Permission::ViewDispensing, Permission::ViewVaccination]) ? [
                'medicationRoutes' => Inertia::defer(fn () => MedicationRoute::orderBy('name')->get(['id', 'name'])),
            ] : []),
            ...($user->can(Permission::ViewVaccination) ? [
                'vaccineCourses' => Inertia::defer(fn () => $this->getVaccineCourses($patient), 'courses'),
                'vaccineOptions' => Inertia::defer(fn () => $this->getVaccineOptions($patient, $schedules), 'courses'),
            ] : []),
            ...($user->can(Permission::ViewAttachment) ? [
                'attachments' => Inertia::defer(fn () => ($selectedVisit ?? $patient)->attachments()->with('uploadedBy')->latest()->get()),
            ] : []),
            ...($user->can(Permission::ViewAppointment) ? [
                'patientAppointments' => Inertia::defer(fn () => $this->getAppointments($patient, $user), 'appointments'),
            ] : []),
            ...($user->can(Permission::ViewBilling) ? [
                'patientBilling' => Inertia::defer(fn () => app(BillingService::class)->patientSummary($patient), 'billing'),
            ] : []),
        ]);
    }

    public function update(UpdatePatientRequest $request, Patient $patient): RedirectResponse
    {
        $patient->update([
            ...$request->validated(),
            'last_modifier' => auth()->id(),
        ]);

        return redirect()->route('patients.index')
            ->with('success', 'Patient updated successfully');
    }

    public function destroy(Patient $patient): RedirectResponse
    {
        $patient->delete();

        return redirect()->route('patients.index')
            ->with('success', 'Patient deleted successfully');
    }

    public function uploadAttachment(StorePatientAttachmentRequest $request, Patient $patient): RedirectResponse
    {
        $file = $request->file('file');
        $path = $file->store('patient-attachments');

        $patient->attachments()->create([
            'visit_id' => $request->validated('visit_id'),
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'uploaded_by' => auth()->id(),
        ]);

        return back()->with('success', 'File uploaded successfully');
    }

    public function deleteAttachment(Patient $patient, PatientAttachment $attachment): RedirectResponse
    {
        abort_unless($attachment->patient_id === $patient->id, 404);

        Storage::delete($attachment->file_path);
        $attachment->delete();

        return back()->with('success', 'File deleted successfully');
    }

    public function viewAttachment(PatientAttachment $attachment): StreamedResponse
    {
        abort_if(! Storage::exists($attachment->file_path), 404);

        return Storage::response(
            $attachment->file_path,
            $attachment->file_name,
            ['Content-Type' => $attachment->file_type, 'X-Content-Type-Options' => 'nosniff'],
            $attachment->opensInBrowser() ? 'inline' : 'attachment',
        );
    }

    private function setAddressParts(Patient $patient): void
    {
        $gazetteer = GazetteerHelper::getGazetteer($patient->address !== null ? (string) $patient->address : null);

        foreach (['province', 'district', 'commune', 'village'] as $part) {
            $patient->{$part} = [
                'name_in_khmer' => $gazetteer[$part]?->name_in_khmer,
                'name_in_latin' => $gazetteer[$part]?->name_in_latin,
                'code' => $gazetteer[$part]?->code,
            ];
        }
    }

    private function getTabPage(Request $request, string ...$tabs): int
    {
        return in_array($request->query('tab'), $tabs, true) ? max(1, $request->integer('page', 1)) : 1;
    }

    /** @return array<string, mixed> */
    private function getAppointments(Patient $patient, User $user): array
    {
        $vaccines = Vaccine::with('ageRules')->get(['id', 'name']);

        return [
            'appointments' => $patient->appointments()
                ->withSummary()
                ->orderByDesc('appointment_date')
                ->orderBy('appointment_time')
                ->orderBy('id')
                ->get()
                ->map(fn (Appointment $appointment) => $appointment->summary($user, $vaccines)),
            'doctors' => User::query()->doctors()->orderBy('name')->get(['id', 'name']),
            'today' => Appointment::today(),
        ];
    }

    private function getActiveVisits(Patient $patient): Collection
    {
        return Visit::where('patient_id', $patient->id)
            ->where('status', 'active')
            ->with('createdBy')
            ->latest()
            ->get()
            ->map(fn (Visit $visit) => [
                'id' => $visit->id,
                'type' => $visit->type,
                'visit_date' => $visit->created_at,
                'created_by' => $visit->createdBy?->name,
            ]);
    }

    private function getConsultations(Request $request, Patient $patient, ?Visit $visit): LengthAwarePaginator
    {
        return $patient->consultations()
            ->with(['createdBy', 'charge.invoice'])
            ->when($visit, fn ($query) => $query->where('visit_id', $visit->id))
            ->latest()
            ->paginate(10, page: $this->getTabPage($request, 'consultation'))
            ->withQueryString()
            ->through(fn (Consultation $consultation) => [
                'id' => $consultation->id,
                'weight' => $consultation->weight ? (float) $consultation->weight : null,
                'chief_complaint' => $consultation->chief_complaint,
                'diagnosis' => $consultation->diagnosis,
                'fee' => $consultation->fee ? (float) $consultation->fee : null,
                'invoice_lock' => $consultation->invoiceLock($request->user()),
                'created_by' => $consultation->createdBy?->name,
                'created_at' => $consultation->created_at,
            ]);
    }

    private function getConsultationDiagnoses(Visit $visit): Collection
    {
        return $visit->consultations()
            ->whereNotNull('diagnosis')
            ->where('diagnosis', '!=', '')
            ->latest()
            ->pluck('diagnosis')
            ->unique()
            ->values();
    }

    private function getSurveillance(Request $request, Patient $patient, ?Visit $visit): LengthAwarePaginator
    {
        return $patient->surveillance()
            ->with('createdBy')
            ->when($visit, fn ($query) => $query->where('visit_id', $visit->id))
            ->latest()
            ->paginate(10, page: $this->getTabPage($request, 'surveillance'))
            ->withQueryString()
            ->through(fn (PatientSurveillance $record) => [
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

    private function getParaClinicRequests(Request $request, Patient $patient, ?Visit $visit): LengthAwarePaginator
    {
        return $patient->paraClinicRequests()
            ->with(['tests', 'charge.invoice'])
            ->when($visit, fn ($query) => $query->where('visit_id', $visit->id))
            ->latest()
            ->paginate(10, page: $this->getTabPage($request, 'para-clinic'))
            ->withQueryString()
            ->through(fn (ParaClinicRequest $paraClinicRequest) => [
                'id' => $paraClinicRequest->id,
                'request_number' => $paraClinicRequest->request_number,
                'external_facility_name' => $paraClinicRequest->external_facility_name,
                'request_date' => $paraClinicRequest->request_date ? Carbon::parse($paraClinicRequest->request_date)->format('d-m-Y H:i') : null,
                'clinical_reason' => $paraClinicRequest->clinical_reason,
                'provisional_diagnosis' => $paraClinicRequest->provisional_diagnosis,
                'notes' => $paraClinicRequest->notes,
                'status' => $paraClinicRequest->status,
                'payment_status' => $paraClinicRequest->payment_status,
                'fee' => (float) $paraClinicRequest->fee,
                'invoice_lock' => $paraClinicRequest->invoiceLock($request->user()),
            ]);
    }

    private function getMedicationOrders(Request $request, ?Visit $visit): array|LengthAwarePaginator
    {
        if (! $visit) {
            return ['data' => [], 'current_page' => 1, 'last_page' => 1, 'per_page' => 10, 'total' => 0, 'from' => 0, 'to' => 0];
        }

        $medicineSearch = $request->string('search')->trim()->toString();

        return $visit->medicationOrders()
            ->when($medicineSearch !== '', fn ($query) => $query->whereHas('medicine',
                fn ($medicine) => $medicine->whereLike('name', "%{$medicineSearch}%")))
            ->with(['medicine', 'route', 'createdBy', 'administrations' => fn ($query) => $query->with('administeredBy')->orderBy('scheduled_at')])
            ->latest()
            ->orderByDesc('id')
            ->paginate(10, page: $this->getTabPage($request, 'medication-orders', 'medication-administration'))
            ->withQueryString()
            ->through(fn (MedicationOrder $order) => [
                'id' => $order->id,
                'medicine' => $order->medicine ? [
                    'id' => $order->medicine->id,
                    'name' => $order->medicine->label,
                    'unit_price' => $order->medicine->unit_price ? (float) $order->medicine->unit_price : null,
                ] : null,
                'route' => $order->route ? ['id' => $order->route->id, 'name' => $order->route->name] : null,
                'dosage' => (float) $order->dosage,
                'unit' => $order->unit,
                'interval' => $order->interval,
                'duration' => $order->duration,
                'cycle_no' => $order->cycle_no,
                'status' => $order->status,
                'starts_at' => $order->starts_at?->toISOString(),
                'notes' => $order->notes,
                'created_by' => $order->createdBy?->name,
                'created_at' => $order->created_at,
                'administrations' => $order->administrations->map(fn (MedicationAdministration $administration) => [
                    'id' => $administration->id,
                    'cycle_no' => $administration->cycle_no,
                    'administration_no' => $administration->administration_no,
                    'total_administrations' => $administration->total_administrations,
                    'scheduled_at' => $administration->scheduled_at->toISOString(),
                    'administered_at' => $administration->administered_at?->toISOString(),
                    'status' => $administration->status,
                    'administered_by' => $administration->administeredBy?->name,
                    'unit_price' => $administration->unit_price ? (float) $administration->unit_price : null,
                    'reason' => $administration->reason,
                    'note' => $administration->note,
                ])->values(),
            ]);
    }

    private function getPrescription(?Visit $visit): ?array
    {
        $prescription = $visit?->prescriptions()
            ->with(['items.medicine', 'items.route', 'items.unit', 'createdBy'])
            ->latest()
            ->first();

        if (! $prescription) {
            return null;
        }

        return [
            'id' => $prescription->id,
            'visit_id' => $prescription->visit_id,
            'notes' => $prescription->notes,
            'created_by' => $prescription->createdBy?->name,
            'created_at' => $prescription->created_at,
            'items' => $prescription->items->map(fn (PrescriptionItem $item) => [
                'id' => $item->id,
                'medicine' => $item->medicine ? ['id' => $item->medicine->id, 'name' => $item->medicine->label] : null,
                'route' => $item->route ? ['id' => $item->route->id, 'name' => $item->route->name] : null,
                'unit' => $item->unit ? ['id' => $item->unit->id, 'name' => $item->unit->name] : null,
                'morning' => $item->morning !== null ? (float) $item->morning : null,
                'afternoon' => $item->afternoon !== null ? (float) $item->afternoon : null,
                'evening' => $item->evening !== null ? (float) $item->evening : null,
                'night' => $item->night !== null ? (float) $item->night : null,
                'number_of_day' => $item->number_of_day,
                'quantity' => $item->quantity ? (float) $item->quantity : null,
                'notes' => $item->notes,
                'medicine_instruction_id' => $item->medicine_instruction_id,
            ])->values(),
        ];
    }

    private function getDispensings(Request $request, Patient $patient, ?Visit $visit): LengthAwarePaginator
    {
        return $patient->medicineDispensings()
            ->with([
                'medicine' => fn ($query) => $query->withTrashed()->with('unit'),
                'unit',
                'visit',
                'dispensedBy',
                'charge.invoice',
            ])
            ->when($visit, fn ($query) => $query->where('visit_id', $visit->id))
            ->latest('dispensed_at')
            ->paginate(10, page: $this->getTabPage($request, 'dispensing'))
            ->withQueryString()
            ->through(fn (MedicineDispensing $dispensing) => [
                'id' => $dispensing->id,
                'medicine' => $dispensing->medicine ? [
                    'id' => $dispensing->medicine->id,
                    'name' => $dispensing->medicine->label,
                ] : null,
                'quantity' => (float) $dispensing->quantity,
                'unit' => $dispensing->unit?->name ?? $dispensing->medicine?->unit?->name,
                'visit' => $dispensing->visit ? [
                    'id' => $dispensing->visit->id,
                    'type' => $dispensing->visit->type,
                    'created_at' => $dispensing->visit->created_at?->toISOString(),
                ] : null,
                'notes' => $dispensing->notes,
                'invoice_lock' => $dispensing->invoiceLock($request->user()),
                'dispensed_by' => $dispensing->dispensedBy?->name,
                'dispensed_at' => $dispensing->dispensed_at?->toISOString(),
            ]);
    }

    private function getMedicines(): Collection
    {
        return Medicine::with('unit')
            ->orderBy('name')
            ->orderBy('strength')
            ->select(['id', 'name', 'strength', 'dosage_form', 'unit_id'])
            ->withStock()
            ->get()
            ->map(fn (Medicine $medicine) => [
                'id' => $medicine->id,
                'name' => $medicine->label,
                'dosage_form' => $medicine->dosage_form,
                'unit_id' => $medicine->unit_id,
                'stock_quantity' => $medicine->stock_quantity,
                'unit' => $medicine->unit ? ['id' => $medicine->unit->id, 'name' => $medicine->unit->name] : null,
            ]);
    }

    private function getVaccineCourses(Patient $patient): Collection
    {
        return VaccineCourse::where('patient_id', $patient->id)
            ->with(['doses.recorder:id,name', 'doses.corrector:id,name', 'doses.route:id,name'])
            ->latest('id')
            ->get()
            ->map(fn (VaccineCourse $course) => $course->summary());
    }

    private function getVaccineOptions(Patient $patient, VaccinationStatusService $schedules): Collection
    {
        return Vaccine::with('ageRules')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Vaccine $vaccine) => [
                'id' => $vaccine->id,
                'name' => $vaccine->name,
                'dates' => $schedules->standardDates($patient, $vaccine),
            ]);
    }
}
