<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreConsultationRequest;
use App\Http\Requests\UpdateConsultationRequest;
use App\Models\Consultation;
use App\Models\Patient;
use App\Models\User;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ConsultationController extends Controller
{
    public function __construct(private readonly BillingService $billing) {}

    public function index(Request $request, Patient $patient): Response
    {
        $consultations = $patient->consultations()
            ->with(['createdBy', 'charge.invoice'])
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Consultation $consultation) => [
                'id' => $consultation->id,
                'weight' => $consultation->weight ? (float) $consultation->weight : null,
                'chief_complaint' => $consultation->chief_complaint,
                'diagnosis' => $consultation->diagnosis,
                'fee' => $consultation->fee ? (float) $consultation->fee : null,
                'created_by' => $consultation->createdBy?->name,
                'created_at' => $consultation->created_at,
                'invoice_lock' => $consultation->invoiceLock($request->user()),
            ]);

        return Inertia::render('patients/partials/tabs/visit-history/partials/tabs/consultation/index', [
            'patientId' => $patient->id,
            'consultations' => $consultations,
        ]);
    }

    public function create(Request $request, Patient $patient): Response
    {
        $visit = $patient->visits()
            ->whereKey($request->query('visit'))
            ->where('status', 'active')
            ->first();

        return Inertia::render('patients/partials/tabs/visit-history/partials/tabs/consultation/create', [
            'patient' => $patient,
            'visitId' => $visit?->id,
        ]);
    }

    public function store(StoreConsultationRequest $request, Patient $patient): RedirectResponse
    {
        $visit = $patient->visits()
            ->whereKey($request->validated('visit_id'))
            ->where('status', 'active')
            ->firstOrFail();

        DB::transaction(function () use ($request, $patient, $visit) {
            $consultation = $patient->consultations()->create(array_merge(
                $request->validated(),
                ['visit_id' => $visit->id, 'created_by' => auth()->id()]
            ));

            $this->billing->syncCharge($consultation);
        });

        return redirect()->route('patients.show', [
            'patient' => $patient,
            'visit' => $visit->id,
            'tab' => 'consultation',
        ])->with('success', 'Consultation created successfully');
    }

    public function show(Request $request, Patient $patient, Consultation $consultation): Response
    {
        abort_unless($consultation->patient_id === $patient->id, 404);

        return Inertia::render('patients/partials/tabs/visit-history/partials/tabs/consultation/show', [
            'patient' => $patient,
            'consultation' => $this->getConsultationData($consultation, $request->user()),
        ]);
    }

    public function edit(Request $request, Patient $patient, Consultation $consultation): Response
    {
        abort_unless($consultation->patient_id === $patient->id, 404);

        return Inertia::render('patients/partials/tabs/visit-history/partials/tabs/consultation/edit', [
            'patient' => $patient,
            'consultation' => $this->getConsultationData($consultation, $request->user()),
        ]);
    }

    public function update(UpdateConsultationRequest $request, Patient $patient, Consultation $consultation): RedirectResponse
    {
        abort_unless($consultation->patient_id === $patient->id, 404);

        DB::transaction(function () use ($request, $consultation) {
            $previousFee = (float) $consultation->fee;
            $consultation->fill($request->validated());

            if ($consultation->isDirty('fee')) {
                $this->billing->ensureNotInvoiced($consultation, $request->user(), 'fee');
            }

            $consultation->save();

            $this->billing->syncCharge($consultation, $previousFee);
        });

        return redirect()->route('patients.show', [
            'patient' => $patient,
            'visit' => $consultation->visit_id,
            'tab' => 'consultation',
        ])->with('success', 'Consultation updated successfully');
    }

    public function destroy(Request $request, Patient $patient, Consultation $consultation): RedirectResponse
    {
        abort_unless($consultation->patient_id === $patient->id, 404);

        DB::transaction(function () use ($request, $consultation) {
            $this->billing->removeCharge($consultation, $request->user());
            $consultation->delete();
        });

        return back()->with('success', 'Consultation deleted successfully');
    }

    /** @return array<string, mixed> */
    private function getConsultationData(Consultation $consultation, User $user): array
    {
        $consultation->load(['createdBy', 'charge.invoice']);

        return [
            'id' => $consultation->id,
            'patient_id' => $consultation->patient_id,
            'visit_id' => $consultation->visit_id,
            'weight' => $consultation->weight ? (float) $consultation->weight : null,
            'chief_complaint' => $consultation->chief_complaint,
            'respiratory_system_symptoms' => $consultation->respiratory_system_symptoms ?? [],
            'respiratory_system_others_note' => $consultation->respiratory_system_others_note,
            'cardiovascular_symptoms' => $consultation->cardiovascular_symptoms ?? [],
            'cardiovascular_others_note' => $consultation->cardiovascular_others_note,
            'neurological_symptoms' => $consultation->neurological_symptoms ?? [],
            'neurological_others_note' => $consultation->neurological_others_note,
            'musculoskeletal_symptoms' => $consultation->musculoskeletal_symptoms ?? [],
            'musculoskeletal_others_note' => $consultation->musculoskeletal_others_note,
            'digestive_symptoms' => $consultation->digestive_symptoms ?? [],
            'digestive_others_note' => $consultation->digestive_others_note,
            'renal_reproductive_symptoms' => $consultation->renal_reproductive_symptoms ?? [],
            'renal_reproductive_others_note' => $consultation->renal_reproductive_others_note,
            'skin_symptoms' => $consultation->skin_symptoms ?? [],
            'skin_others_note' => $consultation->skin_others_note,
            'eye_symptoms' => $consultation->eye_symptoms ?? [],
            'eye_others_note' => $consultation->eye_others_note,
            'ear_symptoms' => $consultation->ear_symptoms ?? [],
            'ear_others_note' => $consultation->ear_others_note,
            'nose_symptoms' => $consultation->nose_symptoms ?? [],
            'nose_others_note' => $consultation->nose_others_note,
            'throat_symptoms' => $consultation->throat_symptoms ?? [],
            'throat_others_note' => $consultation->throat_others_note,
            'psychology_symptoms' => $consultation->psychology_symptoms ?? [],
            'psychology_others_note' => $consultation->psychology_others_note,
            'diagnosis' => $consultation->diagnosis,
            'note' => $consultation->note,
            'fee' => $consultation->fee ? (float) $consultation->fee : null,
            'created_by' => $consultation->createdBy?->name,
            'created_at' => $consultation->created_at,
            'invoice_lock' => $consultation->invoiceLock($user),
        ];
    }
}
