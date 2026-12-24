<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Http\Requests\AdministerVaccinationRequest;
use App\Http\Requests\StoreExternalVaccinationRequest;
use App\Http\Requests\StorePatientVaccinePackageRequest;
use App\Http\Requests\StoreVaccinationAdverseEventRequest;
use App\Http\Requests\StoreVaccinationOutcomeRequest;
use App\Http\Requests\StoreVaccinationScreeningRequest;
use App\Http\Requests\StoreVaccinationSeriesRequest;
use App\Http\Requests\UpdateVaccinationSeriesRequest;
use App\Models\Patient;
use App\Models\PatientVaccination;
use App\Models\PatientVaccinePackage as PatientVaccinePackageModel;
use App\Models\VaccinationScreening;
use App\Models\VaccinationSeries;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use App\Models\Visit;
use App\Services\Vaccination\VaccinationStatusService;
use App\Services\Vaccination\VaccinationWorkflowService;
use App\Services\Vaccination\VaccineInventoryService;
use App\Services\Vaccination\VaccinePackageService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VaccinationController extends Controller
{
    public function __construct(
        private readonly VaccinationStatusService $statusService,
        private readonly VaccinationWorkflowService $workflowService,
        private readonly VaccineInventoryService $inventoryService,
        private readonly VaccinePackageService $packageService,
    ) {}

    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('vaccination/index', [
            'search' => $search,
            'patients' => Patient::query()
                ->when($search, fn ($query) => $query
                    ->where('khmer_first_name', 'like', "%{$search}%")
                    ->orWhere('khmer_last_name', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%"))
                ->latest()
                ->limit(10)
                ->get(['id', 'khmer_first_name', 'khmer_last_name', 'first_name', 'last_name', 'phone_number', 'date_of_birth', 'gender']),
            'activeVisits' => ! $request->user()->can(Permission::ViewVisit) ? [] : Visit::query()
                ->with('patient')
                ->where('status', 'active')
                ->latest()
                ->limit(10)
                ->get()
                ->map(fn ($visit) => [
                    'id' => $visit->id,
                    'type' => $visit->type,
                    'visit_date' => $visit->created_at,
                    'patient' => $visit->patient ? [
                        'id' => $visit->patient->id,
                        'khmer_first_name' => $visit->patient->khmer_first_name,
                        'khmer_last_name' => $visit->patient->khmer_last_name,
                        'first_name' => $visit->patient->first_name,
                        'last_name' => $visit->patient->last_name,
                        'phone_number' => $visit->patient->phone_number,
                    ] : null,
                ]),
        ]);
    }

    public function workflow(Request $request, Patient $patient): Response
    {
        $selectedVisitId = $request->query('visit');

        $user = $request->user();

        $allVisits = $user->can(Permission::ViewVisit)
            ? $patient->visits()->latest()->get()
                ->each(fn (Visit $visit) => $visit->hideBillingFrom($user))
            : collect();

        $selectedVisit = $allVisits->firstWhere('id', (int) $selectedVisitId)
            ?? $allVisits->firstWhere('status', 'active');

        $vaccines = Vaccine::with('ageRules')->orderBy('name')->get();

        return Inertia::render('vaccination/workflow', [
            'patient' => $patient,
            'selectedVisit' => $selectedVisit,
            'allVisits' => $allVisits,
            'vaccines' => $vaccines->map(function (Vaccine $vaccine) use ($patient) {
                $status = $this->statusService->for($patient, $vaccine);
                $coverage = $this->packageService->activeCoverage($patient, $vaccine);

                return [
                    'id' => $vaccine->id,
                    'name' => $vaccine->name,
                    'description' => $vaccine->description,
                    'status' => $status,
                    'usable_lots' => $this->inventoryService->usableLots($vaccine)->map(fn ($lot) => [
                        'id' => $lot->id,
                        'lot_number' => $lot->lot_number,
                        'expiry_date' => $lot->expiry_date?->toDateString(),
                        'remaining_quantity' => $lot->remaining_quantity,
                    ])->values(),
                    'package_coverage' => $coverage ? [
                        'package_name' => $coverage['package_name'],
                        'remaining_doses' => $coverage['remaining_doses'],
                    ] : null,
                ];
            })->values(),
            'series' => $patient->vaccinationSeries()
                ->with('vaccine')
                ->latest()
                ->get(),
            'vaccinations' => $patient->vaccinations()
                ->with(['vaccine', 'lot', 'administeredBy', 'series', 'screening'])
                ->latest('administered_date')
                ->latest('id')
                ->get(),
            'screenings' => VaccinationScreening::query()
                ->where('patient_id', $patient->id)
                ->with('vaccine')
                ->latest()
                ->get(),
            'packages' => VaccinePackage::query()
                ->where('is_active', true)
                ->with(['items.vaccine'])
                ->orderBy('name')
                ->get(),
            'patientPackages' => PatientVaccinePackageModel::query()
                ->where('patient_id', $patient->id)
                ->with(['package', 'items.vaccine'])
                ->latest()
                ->get(),
            'outcome' => $selectedVisit?->vaccinationOutcome,
            'adverseEvents' => $patient->vaccinationAdverseEvents()
                ->with('vaccine')
                ->latest()
                ->get(),
        ]);
    }

    public function startVisit(Patient $patient): RedirectResponse
    {
        if ($patient->visits()->where('status', 'active')->exists()) {
            $visit = $patient->visits()->where('status', 'active')->latest()->first();

            return redirect()->route('vaccination.workflow', [
                'patient' => $patient,
                'visit' => $visit->id,
            ])->with('success', 'This patient already has an active visit. It is now selected.');
        }

        try {
            $visit = DB::transaction(fn () => $patient->visits()->create([
                'type' => 'OPD',
                'status' => 'active',
                'created_by' => auth()->id(),
            ]));
        } catch (QueryException $exception) {
            if (str_contains($exception->getMessage(), 'visits_one_active_per_patient')) {
                return back()->with('error', 'This patient already has an active visit.');
            }

            throw $exception;
        }

        return redirect()->route('vaccination.workflow', [
            'patient' => $patient,
            'visit' => $visit->id,
        ])->with('success', 'Visit started successfully');
    }

    public function startSeries(StoreVaccinationSeriesRequest $request, Patient $patient): RedirectResponse
    {
        $vaccine = Vaccine::findOrFail($request->validated('vaccine_id'));
        $series = $this->workflowService->startSeries($patient, $vaccine, auth()->id());

        return back()->with('success', 'Vaccination series started successfully')
            ->with('series_id', $series->id);
    }

    public function storeExternalDose(StoreExternalVaccinationRequest $request, Patient $patient): RedirectResponse
    {
        $vaccine = Vaccine::findOrFail($request->validated('vaccine_id'));

        $this->workflowService->recordExternalDose(
            $patient,
            $vaccine,
            $request->validated(),
            auth()->id(),
        );

        return back()->with('success', 'External dose recorded successfully');
    }

    public function storeScreening(StoreVaccinationScreeningRequest $request, Patient $patient): RedirectResponse
    {
        $vaccine = Vaccine::findOrFail($request->validated('vaccine_id'));
        $visitId = $request->validated('visit_id');
        $visit = $visitId ? Visit::find($visitId) : null;

        $screening = $this->workflowService->screen(
            $patient,
            $vaccine,
            $visit,
            $request->validated(),
            auth()->id(),
        );

        return back()
            ->with('success', 'Screening saved successfully')
            ->with('screening_id', $screening->id);
    }

    public function storeDose(AdministerVaccinationRequest $request, Visit $visit, Patient $patient): RedirectResponse
    {
        $vaccine = Vaccine::findOrFail($request->validated('vaccine_id'));
        $series = VaccinationSeries::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->findOrFail($request->validated('series_id'));
        $screening = VaccinationScreening::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->findOrFail($request->validated('screening_id'));

        $result = $this->workflowService->administer(
            $visit,
            $patient,
            $vaccine,
            $series,
            $screening,
            $request->validated(),
            $request->safe()->boolean('use_package'),
            auth()->id(),
        );

        return back()
            ->with('success', 'Vaccination dose administered successfully')
            ->with('workflow_result', [
                'status' => $result['status'],
                'covered_by_package' => $result['covered_by_package'],
                'next_dose_due_date' => $result['status']['next_dose_due_date'],
            ]);
    }

    public function storeOutcome(StoreVaccinationOutcomeRequest $request, Visit $visit, Patient $patient): RedirectResponse
    {
        abort_unless($visit->patient_id === $patient->id, 404);

        $this->workflowService->recordOutcome($visit, $patient, $request->validated(), auth()->id());

        return back()->with('success', 'Visit outcome saved successfully');
    }

    public function storeAdverseEvent(StoreVaccinationAdverseEventRequest $request, Visit $visit, Patient $patient): RedirectResponse
    {
        abort_unless($visit->patient_id === $patient->id, 404);

        $vaccinationId = $request->validated('patient_vaccination_id');
        $vaccination = $vaccinationId
            ? PatientVaccination::query()
                ->where('patient_id', $patient->id)
                ->find($vaccinationId)
            : null;

        $this->workflowService->recordAdverseEvent(
            $patient,
            $visit,
            $vaccination,
            $request->validated(),
            auth()->id(),
        );

        return back()->with('success', 'Adverse event saved successfully');
    }

    public function updateSeries(UpdateVaccinationSeriesRequest $request, VaccinationSeries $series): RedirectResponse
    {
        $this->workflowService->updateSeriesStatus(
            $series,
            $request->validated('status'),
            $request->validated('protocol_note'),
        );

        return back()->with('success', 'Vaccination series updated successfully');
    }

    public function purchasePackage(StorePatientVaccinePackageRequest $request, Patient $patient): RedirectResponse
    {
        $amountPaid = $request->validated('amount_paid');
        $package = VaccinePackage::query()
            ->where('is_active', true)
            ->with('items')
            ->findOrFail($request->validated('vaccine_package_id'));

        $this->packageService->purchase(
            $patient,
            $package,
            $request->validated('purchase_visit_id'),
            $amountPaid !== null ? (float) $amountPaid : null,
        );

        return back()->with('success', 'Vaccine package purchased successfully');
    }
}
