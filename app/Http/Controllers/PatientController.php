<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Helpers\GazetteerHelper;
use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Models\MedicalHistoryEntry;
use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\MedicineInstruction;
use App\Models\Patient;
use App\Models\PatientAttachment;
use App\Models\Unit;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\Visit;
use App\Services\PatientMedicalHistory;
use App\Services\Vaccination\VaccinationStatusService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PatientController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        return Inertia::render('patients/index', [
            'patients' => Patient::query()
                ->latest()
                ->when($search, fn ($query) => $query
                    ->where('khmer_first_name', 'like', "%{$search}%")
                    ->orWhere('khmer_last_name', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StorePatientRequest $request)
    {
        Patient::create($request->validated());

        return redirect()->route('patients.index')
            ->with('success', 'Patient created successfully');
    }

    public function show(Request $request, Patient $patient, VaccinationStatusService $schedules)
    {
        $gazetteer = GazetteerHelper::getGazetteer($patient->address !== null ? (string) $patient->address : null);

        $patient->province = [
            'name_in_khmer' => $gazetteer['province']?->name_in_khmer,
            'name_in_latin' => $gazetteer['province']?->name_in_latin,
            'code' => $gazetteer['province']?->code,
        ];
        $patient->district = [
            'name_in_khmer' => $gazetteer['district']?->name_in_khmer,
            'name_in_latin' => $gazetteer['district']?->name_in_latin,
            'code' => $gazetteer['district']?->code,
        ];
        $patient->commune = [
            'name_in_khmer' => $gazetteer['commune']?->name_in_khmer,
            'name_in_latin' => $gazetteer['commune']?->name_in_latin,
            'code' => $gazetteer['commune']?->code,
        ];
        $patient->village = [
            'name_in_khmer' => $gazetteer['village']?->name_in_khmer,
            'name_in_latin' => $gazetteer['village']?->name_in_latin,
            'code' => $gazetteer['village']?->code,
        ];

        $user = $request->user();
        $canViewVisits = $user->can(Permission::ViewVisit);

        $allVisits = $canViewVisits
            ? $patient->visits()->with('createdBy')->latest()->orderByDesc('id')->get()
                ->each(fn (Visit $visit) => $visit->hideBillingFrom($user))
            : collect();

        $selectedVisit = $allVisits->firstWhere('id', $request->integer('visit'))
            ?? $allVisits->firstWhere('status', 'active')
            ?? $allVisits->first();

        $selectedVisitId = $selectedVisit?->id;
        $tab = $request->query('tab');
        $pageFor = fn (string ...$tabs) => in_array($tab, $tabs, true) ? max(1, $request->integer('page', 1)) : 1;
        $medicineSearch = $request->string('search')->trim()->toString();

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
                'activeVisits' => Inertia::defer(function () use ($patient) {
                    return Visit::where('patient_id', $patient->id)
                        ->where('status', 'active')
                        ->with('createdBy')
                        ->latest()
                        ->get()
                        ->map(fn ($v) => [
                            'id' => $v->id,
                            'type' => $v->type,
                            'visit_date' => $v->visit_date,
                            'created_by' => $v->createdBy?->name,
                        ]);
                }),
            ] : []),
            ...($user->can(Permission::ViewConsultation) ? [
                'consultations' => Inertia::defer(function () use ($patient, $selectedVisitId, $pageFor) {
                    return $patient->consultations()
                        ->with('createdBy')
                        ->when($selectedVisitId, fn ($q) => $q->where('visit_id', $selectedVisitId))
                        ->latest()
                        ->paginate(10, page: $pageFor('consultation'))
                        ->withQueryString()
                        ->through(fn ($c) => [
                            'id' => $c->id,
                            'weight' => $c->weight ? (float) $c->weight : null,
                            'chief_complaint' => $c->chief_complaint,
                            'diagnosis' => $c->diagnosis,
                            'fee' => $c->fee ? (float) $c->fee : null,
                            'created_by' => $c->createdBy?->name,
                            'created_at' => $c->created_at,
                        ]);
                }),
            ] : []),
            'consultationDiagnoses' => Inertia::defer(function () use ($selectedVisit, $user) {
                if (! $selectedVisit || ! $user->can(Permission::ViewConsultation)) {
                    return [];
                }

                return $selectedVisit->consultations()
                    ->whereNotNull('diagnosis')
                    ->where('diagnosis', '!=', '')
                    ->latest()
                    ->pluck('diagnosis')
                    ->unique()
                    ->values();
            }),
            ...($user->can(Permission::ViewSurveillance) ? [
                'surveillance' => Inertia::defer(function () use ($patient, $selectedVisitId, $pageFor) {
                    return $patient->surveillance()
                        ->with('createdBy')
                        ->when($selectedVisitId, fn ($q) => $q->where('visit_id', $selectedVisitId))
                        ->latest()
                        ->paginate(10, page: $pageFor('surveillance'))
                        ->withQueryString()
                        ->through(fn ($s) => [
                            'id' => $s->id,
                            'systolic' => $s->systolic,
                            'diastolic' => $s->diastolic,
                            'pulse' => $s->pulse,
                            'temperature' => (float) $s->temperature,
                            'rr' => $s->rr,
                            'spo2' => $s->spo2,
                            'o2_supply' => $s->o2_supply,
                            'note' => $s->note,
                            'created_by' => $s->createdBy?->name,
                            'created_at' => $s->created_at,
                        ]);
                }),
            ] : []),
            ...($user->can(Permission::ViewParaClinicRequest) ? [
                'paraClinicRequests' => Inertia::defer(function () use ($patient, $selectedVisitId, $pageFor) {
                    return $patient->paraClinicRequests()
                        ->with(['tests'])
                        ->when($selectedVisitId, fn ($q) => $q->where('visit_id', $selectedVisitId))
                        ->latest()
                        ->paginate(10, page: $pageFor('para-clinic'))
                        ->withQueryString()
                        ->through(fn ($r) => [
                            'id' => $r->id,
                            'request_number' => $r->request_number,
                            'external_facility_name' => $r->external_facility_name,
                            'request_date' => $r->request_date ? Carbon::parse($r->request_date)->format('d-m-Y H:i') : null,
                            'clinical_reason' => $r->clinical_reason,
                            'provisional_diagnosis' => $r->provisional_diagnosis,
                            'notes' => $r->notes,
                            'status' => $r->status,
                            'payment_status' => $r->payment_status,
                            'fee' => (float) $r->fee,
                        ]);
                }),
            ] : []),
            ...($user->can(Permission::ViewMedicationOrder) ? [
                'medicationOrders' => Inertia::defer(function () use ($selectedVisit, $medicineSearch, $pageFor) {
                    if (! $selectedVisit) {
                        return ['data' => [], 'current_page' => 1, 'last_page' => 1, 'per_page' => 10, 'total' => 0, 'from' => 0, 'to' => 0];
                    }

                    return $selectedVisit->medicationOrders()
                        ->when($medicineSearch !== '', fn ($query) => $query->whereHas('medicine',
                            fn ($medicine) => $medicine->whereLike('name', "%{$medicineSearch}%")))
                        ->with(['medicine', 'route', 'createdBy', 'administrations' => fn ($q) => $q->orderBy('scheduled_at')])
                        ->latest()
                        ->orderByDesc('id')
                        ->paginate(10, page: $pageFor('medication-orders', 'medication-administration'))
                        ->withQueryString()
                        ->through(fn ($m) => [
                            'id' => $m->id,
                            'medicine' => $m->medicine ? ['id' => $m->medicine->id, 'name' => $m->medicine->name, 'unit_price' => $m->medicine->unit_price ? (float) $m->medicine->unit_price : null] : null,
                            'route' => $m->route ? ['id' => $m->route->id, 'name' => $m->route->name] : null,
                            'dosage' => (float) $m->dosage,
                            'unit' => $m->unit,
                            'interval' => $m->interval,
                            'duration' => $m->duration,
                            'cycle_no' => $m->cycle_no,
                            'status' => $m->status,
                            'starts_at' => $m->starts_at?->toISOString(),
                            'notes' => $m->notes,
                            'created_by' => $m->createdBy?->name,
                            'created_at' => $m->created_at,
                            'administrations' => $m->administrations->map(fn ($a) => [
                                'id' => $a->id,
                                'cycle_no' => $a->cycle_no,
                                'administration_no' => $a->administration_no,
                                'total_administrations' => $a->total_administrations,
                                'scheduled_at' => $a->scheduled_at->toISOString(),
                                'administered_at' => $a->administered_at?->toISOString(),
                                'status' => $a->status,
                                'administered_by' => $a->administeredBy?->name,
                                'unit_price' => $a->unit_price ? (float) $a->unit_price : null,
                                'reason' => $a->reason,
                                'note' => $a->note,
                            ])->values(),
                        ]);
                }),
            ] : []),
            ...($user->can(Permission::ViewPrescription) ? [
                'prescription' => Inertia::defer(function () use ($selectedVisit) {
                    if (! $selectedVisit) {
                        return null;
                    }

                    $prescription = $selectedVisit->prescriptions()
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
                        'items' => $prescription->items->map(fn ($i) => [
                            'id' => $i->id,
                            'medicine' => $i->medicine ? ['id' => $i->medicine->id, 'name' => $i->medicine->name] : null,
                            'route' => $i->route ? ['id' => $i->route->id, 'name' => $i->route->name] : null,
                            'unit' => $i->unit ? ['id' => $i->unit->id, 'name' => $i->unit->name] : null,
                            'morning' => $i->morning !== null ? (float) $i->morning : null,
                            'afternoon' => $i->afternoon !== null ? (float) $i->afternoon : null,
                            'evening' => $i->evening !== null ? (float) $i->evening : null,
                            'night' => $i->night !== null ? (float) $i->night : null,
                            'number_of_day' => $i->number_of_day,
                            'quantity' => $i->quantity ? (float) $i->quantity : null,
                            'notes' => $i->notes,
                            'medicine_instruction_id' => $i->medicine_instruction_id,
                        ])->values(),
                    ];
                }),
            ] : []),
            ...($user->can(Permission::ViewDispensing) ? [
                'dispensings' => Inertia::defer(function () use ($patient, $pageFor) {
                    return $patient->medicineDispensings()
                        ->with([
                            'medicine' => fn ($query) => $query->withTrashed()->with('unit'),
                            'unit',
                            'visit',
                            'dispensedBy',
                        ])
                        ->latest('dispensed_at')
                        ->paginate(10, page: $pageFor('dispensing'))
                        ->withQueryString()
                        ->through(fn ($dispensing) => [
                            'id' => $dispensing->id,
                            'medicine' => $dispensing->medicine ? [
                                'id' => $dispensing->medicine->id,
                                'name' => $dispensing->medicine->name,
                            ] : null,
                            'quantity' => (float) $dispensing->quantity,
                            'unit' => $dispensing->unit?->name ?? $dispensing->medicine?->unit?->name,
                            'visit' => $dispensing->visit ? [
                                'id' => $dispensing->visit->id,
                                'type' => $dispensing->visit->type,
                                'created_at' => $dispensing->visit->created_at?->toISOString(),
                            ] : null,
                            'notes' => $dispensing->notes,
                            'dispensed_by' => $dispensing->dispensedBy?->name,
                            'dispensed_at' => $dispensing->dispensed_at?->toISOString(),
                        ]);
                }),
            ] : []),
            ...($user->canAny([Permission::ViewMedicationOrder, Permission::ViewPrescription, Permission::ViewDispensing]) ? [
                'medicines' => Inertia::defer(fn () => Medicine::with('unit')->orderBy('name')->get(['id', 'name', 'unit_id', 'strength'])->map(fn ($medicine) => [
                    'id' => $medicine->id,
                    'name' => $medicine->name,
                    'unit_id' => $medicine->unit_id,
                    'strength' => $medicine->strength,
                    'unit' => $medicine->unit ? ['id' => $medicine->unit->id, 'name' => $medicine->unit->name] : null,
                ])),
                'units' => Inertia::defer(fn () => Unit::orderBy('name')->get(['id', 'name'])),
                'medicationRoutes' => Inertia::defer(fn () => MedicationRoute::orderBy('name')->get(['id', 'name'])),
                'medicineInstructions' => Inertia::defer(fn () => MedicineInstruction::orderBy('name')->get(['id', 'name'])),
            ] : []),
            ...($user->can(Permission::ViewVaccination) ? [
                'vaccineCourses' => Inertia::defer(fn () => VaccineCourse::where('patient_id', $patient->id)
                    ->with('doses.recorder:id,name')
                    ->latest('id')
                    ->get()
                    ->map(fn (VaccineCourse $course) => $course->summary()), 'courses'),
                'vaccineOptions' => Inertia::defer(fn () => Vaccine::with('ageRules')
                    ->orderBy('name')->get(['id', 'name'])
                    ->map(fn (Vaccine $vaccine) => [
                        'id' => $vaccine->id,
                        'name' => $vaccine->name,
                        'dates' => $schedules->standardDates($patient, $vaccine),
                    ]), 'courses'),
            ] : []),
            ...($user->can(Permission::ViewAttachment) ? [
                'attachments' => Inertia::defer(function () use ($patient, $selectedVisit) {
                    return $selectedVisit
                        ? $selectedVisit->attachments()->with('uploadedBy')->latest()->get()
                        : $patient->attachments()->with('uploadedBy')->latest()->get();
                }),
            ] : []),
            ...($user->can(Permission::ViewBilling) ? [
                'billing' => Inertia::defer(fn () => $selectedVisit?->billingSummary()),
            ] : []),
        ]);
    }

    public function update(UpdatePatientRequest $request, Patient $patient)
    {
        $patient->update(array_merge(
            $request->validated(),
            ['last_modifier' => auth()->id()]
        ));

        return redirect()->route('patients.index')
            ->with('success', 'Patient updated successfully');
    }

    public function destroy(Patient $patient)
    {
        $patient->delete();

        return redirect()->route('patients.index')
            ->with('success', 'Patient deleted successfully');
    }

    public function uploadAttachment(Request $request, Patient $patient)
    {
        $allowedExtensions = [
            'jpg', 'jpeg', 'jpe', 'png', 'gif', 'webp', 'bmp', 'svg',
            'tif', 'tiff', 'heic', 'heif', 'avif', 'ico',
            'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
            'odt', 'ods', 'odp', 'rtf', 'csv', 'txt', 'md', 'json', 'xml',
            'zip', 'rar', '7z', 'tar', 'gz',
        ];

        $request->validate([
            'file' => [
                'required',
                'file',
                'max:20480',
                'extensions:'.implode(',', $allowedExtensions),
            ],
            'visit_id' => ['nullable', 'integer', 'exists:visits,id'],
        ], [
            'file.required' => 'Please choose a file to upload.',
            'file.max' => 'The file is too large. Maximum allowed size is 20 MB.',
            'file.extensions' => 'This file type is not supported. Allowed types: images, PDF, Office documents, OpenDocument, CSV, TXT, JSON, XML, and archives (ZIP, RAR, 7Z, TAR, GZ).',
        ]);

        $file = $request->file('file');
        $path = $file->store('patient-attachments');

        $patient->attachments()->create([
            'visit_id' => $request->input('visit_id'),
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'uploaded_by' => auth()->id(),
        ]);

        return back()->with('success', 'File uploaded.');
    }

    public function deleteAttachment(Patient $patient, PatientAttachment $attachment)
    {
        Storage::delete($attachment->file_path);
        $attachment->delete();

        return back()->with('success', 'File deleted.');
    }

    public function viewAttachment(PatientAttachment $attachment)
    {
        abort_if(! Storage::exists($attachment->file_path), 404);

        return response()->stream(function () use ($attachment) {
            echo Storage::get($attachment->file_path);
        }, 200, [
            'Content-Type' => $attachment->file_type,
            'Content-Disposition' => 'inline; filename="'.$attachment->file_name.'"',
        ]);
    }

    public function serverAutocomplete(Request $request)
    {
        $q = $request->query('search');

        return Patient::where('khmer_first_name', 'like', "%{$q}%")
            ->orWhere('khmer_last_name', 'like', "%{$q}%")
            ->orWhere('first_name', 'like', "%{$q}%")
            ->orWhere('last_name', 'like', "%{$q}%")
            ->orWhere('phone_number', 'like', "%{$q}%")
            ->limit(25)
            ->get()
            ->map(fn ($p) => [
                'value' => $p->id,
                'label' => "{$p->khmer_first_name} {$p->khmer_last_name}",
            ]);
    }
}
