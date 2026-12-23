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
use App\Models\VaccinationSeries;
use App\Models\VaccinationScreening;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use App\Models\Visit;
use App\Services\Vaccination\VaccinationStatusService;
use App\Services\Vaccination\VaccinationWorkflowService;
use App\Services\Vaccination\VaccineInventoryService;
use App\Services\Vaccination\VaccinePackageService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class VaccinationController extends Controller
{
    public function __construct(
        private readonly VaccinationStatusService $statusService,
        private readonly VaccinationWorkflowService $workflowService,
        private readonly VaccineInventoryService $inventoryService,
        private readonly VaccinePackageService $packageService,
    ) {}

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search'));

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
                    'visit_date' => $visit->visit_date,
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

    public function workflow(Request $request, Patient $patient)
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

    public function startVisit(Patient $patient)
    {
        if ($patient->visits()->where('status', 'active')->exists()) {
            $visit = $patient->visits()->where('status', 'active')->latest()->first();

            return redirect()->route('vaccination.workflow', [
                'patient' => $patient,
                'visit' => $visit->id,
            ])->with('success', 'patients.show.activeVisitSelected');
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
        ])->with('success', 'patients.vaccination.visitStarted');
    }

    public function startSeries(StoreVaccinationSeriesRequest $request, Patient $patient)
    {
        $vaccine = Vaccine::findOrFail($request->vaccine_id);
        $series = $this->workflowService->startSeries($patient, $vaccine, auth()->id());

        return back()->with('success', 'patients.vaccination.seriesStarted')
            ->with('series_id', $series->id);
    }

    public function storeExternalDose(StoreExternalVaccinationRequest $request, Patient $patient)
    {
        $vaccine = Vaccine::findOrFail($request->vaccine_id);

        $this->workflowService->recordExternalDose(
            $patient,
            $vaccine,
            $request->validated(),
            auth()->id(),
        );

        return back()->with('success', 'patients.vaccination.externalDoseRecorded');
    }

    public function storeScreening(StoreVaccinationScreeningRequest $request, Patient $patient)
    {
        $vaccine = Vaccine::findOrFail($request->vaccine_id);
        $visit = $request->visit_id ? Visit::find($request->visit_id) : null;

        $screening = $this->workflowService->screen(
            $patient,
            $vaccine,
            $visit,
            $request->validated(),
            auth()->id(),
        );

        return back()
            ->with('success', 'patients.vaccination.screeningSaved')
            ->with('screening_id', $screening->id);
    }

    public function storeDose(AdministerVaccinationRequest $request, Visit $visit, Patient $patient)
    {
        $vaccine = Vaccine::findOrFail($request->vaccine_id);
        $series = VaccinationSeries::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->findOrFail($request->series_id);
        $screening = VaccinationScreening::query()
            ->where('patient_id', $patient->id)
            ->where('vaccine_id', $vaccine->id)
            ->findOrFail($request->screening_id);

        $result = $this->workflowService->administer(
            $visit,
            $patient,
            $vaccine,
            $series,
            $screening,
            $request->validated(),
            (bool) $request->boolean('use_package'),
            auth()->id(),
        );

        return back()
            ->with('success', 'patients.vaccination.doseAdministered')
            ->with('workflow_result', [
                'status' => $result['status'],
                'covered_by_package' => $result['covered_by_package'],
                'next_dose_due_date' => $result['status']['next_dose_due_date'],
            ]);
    }

    public function storeOutcome(StoreVaccinationOutcomeRequest $request, Visit $visit, Patient $patient)
    {
        $this->workflowService->recordOutcome($visit, $patient, $request->validated(), auth()->id());

        return back()->with('success', 'patients.vaccination.outcomeSaved');
    }

    public function storeAdverseEvent(StoreVaccinationAdverseEventRequest $request, Visit $visit, Patient $patient)
    {
        $vaccination = $request->patient_vaccination_id
            ? PatientVaccination::query()
                ->where('patient_id', $patient->id)
                ->find($request->patient_vaccination_id)
            : null;

        $this->workflowService->recordAdverseEvent(
            $patient,
            $visit,
            $vaccination,
            $request->validated(),
            auth()->id(),
        );

        return back()->with('success', 'patients.vaccination.adverseEventSaved');
    }

    public function updateSeries(UpdateVaccinationSeriesRequest $request, VaccinationSeries $series)
    {
        $this->workflowService->updateSeriesStatus(
            $series,
            $request->status,
            $request->protocol_note,
        );

        return back()->with('success', 'patients.vaccination.seriesUpdated');
    }

    public function purchasePackage(StorePatientVaccinePackageRequest $request, Patient $patient)
    {
        $package = VaccinePackage::query()
            ->where('is_active', true)
            ->with('items')
            ->findOrFail($request->vaccine_package_id);

        $this->packageService->purchase(
            $patient,
            $package,
            $request->purchase_visit_id,
            $request->amount_paid !== null ? (float) $request->amount_paid : null,
        );

        return back()->with('success', 'patients.vaccination.packagePurchased');
    }
}
