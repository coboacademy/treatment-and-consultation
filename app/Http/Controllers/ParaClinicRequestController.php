<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreParaClinicRequest;
use App\Http\Requests\UpdateParaClinicRequest;
use App\Http\Requests\UpdateParaClinicStatusRequest;
use App\Models\DiagnosticTest;
use App\Models\ParaClinicRequest;
use App\Models\ParaClinicRequestTest;
use App\Models\User;
use App\Services\BillingService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ParaClinicRequestController extends Controller
{
    public function __construct(private readonly BillingService $billing) {}

    public function show(Request $request, ParaClinicRequest $paraClinicRequest): JsonResponse
    {
        $paraClinicRequest->load(['tests.diagnosticTest', 'createdBy', 'updatedBy', 'charge.invoice']);

        return response()->json([
            'id' => $paraClinicRequest->id,
            'request_number' => $paraClinicRequest->request_number,
            'patient_id' => $paraClinicRequest->patient_id,
            'visit_id' => $paraClinicRequest->visit_id,
            'request_date' => Carbon::parse($paraClinicRequest->request_date)->format('d-m-Y H:i'),
            'external_facility_name' => $paraClinicRequest->external_facility_name,
            'clinical_reason' => $paraClinicRequest->clinical_reason,
            'provisional_diagnosis' => $paraClinicRequest->provisional_diagnosis,
            'notes' => $paraClinicRequest->notes,
            'status' => $paraClinicRequest->status,
            'fee' => (float) $paraClinicRequest->fee,
            'payment_status' => $paraClinicRequest->payment_status,
            'payment_date' => $paraClinicRequest->payment_date,
            'tests' => $paraClinicRequest->tests->map(fn (ParaClinicRequestTest $test) => [
                'id' => $test->id,
                'diagnostic_test_id' => $test->diagnostic_test_id,
                'test_name' => $test->test_name,
                'test_category' => $test->test_category,
                'price' => (float) $test->price,
            ]),
            'invoice_lock' => $paraClinicRequest->invoiceLock($request->user()),
            'created_by' => $paraClinicRequest->createdBy?->name,
            'created_at' => Carbon::parse($paraClinicRequest->created_at)->format('d-m-Y H:i'),
            'updated_at' => Carbon::parse($paraClinicRequest->updated_at)->format('d-m-Y H:i'),
        ]);
    }

    public function store(StoreParaClinicRequest $request): RedirectResponse
    {
        $data = $request->safe()->except(['tests']);

        $data['request_date'] = Carbon::createFromFormat('d-m-Y H:i', $data['request_date'])->format('Y-m-d H:i');

        $diagnosticTestIds = $request->validated('tests');

        DB::transaction(function () use ($data, $diagnosticTestIds) {
            $paraClinicRequest = ParaClinicRequest::create($data);

            $this->syncTests($paraClinicRequest, $diagnosticTestIds);

            $paraClinicRequest->update(['fee' => $paraClinicRequest->tests()->sum('price')]);

            $this->billing->syncCharge($paraClinicRequest);
        });

        return back()->with('success', 'Para clinic request created successfully');
    }

    public function update(UpdateParaClinicRequest $request, ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        $data = $request->safe()->except(['tests']);
        $data['request_date'] = Carbon::createFromFormat('d-m-Y H:i', $data['request_date'])->format('Y-m-d H:i');

        $diagnosticTestIds = $request->validated('tests');

        DB::transaction(function () use ($request, $paraClinicRequest, $data, $diagnosticTestIds) {
            $previousFee = (float) $paraClinicRequest->fee;
            $paraClinicRequest->update($data);

            if ($diagnosticTestIds !== null) {
                $this->changeTests($paraClinicRequest, $diagnosticTestIds, $request->user());
            }

            $this->billing->syncCharge($paraClinicRequest, $previousFee);
        });

        return back()->with('success', 'Para clinic request updated successfully');
    }

    public function destroy(Request $request, ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        DB::transaction(function () use ($request, $paraClinicRequest) {
            $this->billing->removeCharge($paraClinicRequest, $request->user());
            $paraClinicRequest->delete();
        });

        return back()->with('success', 'Para clinic request deleted successfully');
    }

    public function updateStatus(UpdateParaClinicStatusRequest $request, ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        $status = $request->validated('status');

        if (! in_array($status, $paraClinicRequest->nextStatuses(), true)) {
            return back()->withErrors(['status' => 'Invalid status transition.']);
        }

        $paraClinicRequest->update(['status' => $status]);

        return back()->with('success', 'Para clinic request status updated successfully');
    }

    /** @param  array<int, int|string>  $diagnosticTestIds */
    private function changeTests(ParaClinicRequest $paraClinicRequest, array $diagnosticTestIds, User $user): void
    {
        if ($this->hasOtherTests($paraClinicRequest, $diagnosticTestIds)) {
            $this->billing->ensureNotInvoiced($paraClinicRequest, $user, 'tests');
        }

        if ($this->billing->isInvoiced($paraClinicRequest)) {
            return;
        }

        $this->syncTests($paraClinicRequest, $diagnosticTestIds);

        $paraClinicRequest->update(['fee' => $paraClinicRequest->tests()->sum('price')]);
    }

    /** @param  array<int, int|string>  $diagnosticTestIds */
    private function hasOtherTests(ParaClinicRequest $paraClinicRequest, array $diagnosticTestIds): bool
    {
        $currentIds = $paraClinicRequest->tests()->whereNotNull('diagnostic_test_id')->pluck('diagnostic_test_id');

        return $currentIds->diff($diagnosticTestIds)->isNotEmpty()
            || collect($diagnosticTestIds)->diff($currentIds)->isNotEmpty();
    }

    /** @param  array<int, int|string>  $diagnosticTestIds */
    private function syncTests(ParaClinicRequest $paraClinicRequest, array $diagnosticTestIds): void
    {
        $paraClinicRequest->tests()
            ->where(fn ($query) => $query
                ->whereNull('diagnostic_test_id')
                ->orWhereNotIn('diagnostic_test_id', $diagnosticTestIds))
            ->delete();

        $diagnosticTests = DiagnosticTest::whereIn('id', $diagnosticTestIds)
            ->whereNotIn('id', $paraClinicRequest->tests()->pluck('diagnostic_test_id'))
            ->get();

        foreach ($diagnosticTests as $diagnosticTest) {
            $paraClinicRequest->tests()->create([
                'diagnostic_test_id' => $diagnosticTest->id,
                'test_category' => 'Laboratory',
                'test_name' => $diagnosticTest->name,
                'price' => (float) $diagnosticTest->price,
            ]);
        }
    }
}
