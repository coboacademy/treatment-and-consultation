<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreParaClinicRequest;
use App\Http\Requests\UpdateParaClinicRequest;
use App\Http\Requests\UpdateParaClinicStatusRequest;
use App\Models\DiagnosticTest;
use App\Models\ParaClinicRequest;
use App\Models\ParaClinicRequestTest;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class ParaClinicRequestController extends Controller
{
    private const STATUS_TRANSITIONS = [
        'pending' => ['requested', 'cancelled'],
        'requested' => ['completed', 'cancelled'],
        'completed' => [],
        'cancelled' => [],
    ];

    public function show(ParaClinicRequest $paraClinicRequest): JsonResponse
    {
        $paraClinicRequest->load(['tests.diagnosticTest', 'createdBy', 'updatedBy']);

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
        });

        return back()->with('success', 'Para clinic request created successfully');
    }

    public function update(UpdateParaClinicRequest $request, ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        $data = $request->safe()->except(['tests']);
        $data['request_date'] = Carbon::createFromFormat('d-m-Y H:i', $data['request_date'])->format('Y-m-d H:i');

        $diagnosticTestIds = $request->validated('tests');

        DB::transaction(function () use ($paraClinicRequest, $data, $diagnosticTestIds) {
            $paraClinicRequest->update($data);

            $this->syncTests($paraClinicRequest, $diagnosticTestIds);

            $paraClinicRequest->update(['fee' => $paraClinicRequest->tests()->sum('price')]);
        });

        return back()->with('success', 'Para clinic request updated successfully');
    }

    public function destroy(ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        $paraClinicRequest->delete();

        return back()->with('success', 'Para clinic request deleted successfully');
    }

    public function updateStatus(UpdateParaClinicStatusRequest $request, ParaClinicRequest $paraClinicRequest): RedirectResponse
    {
        $status = $request->validated('status');
        $allowed = self::STATUS_TRANSITIONS[$paraClinicRequest->status] ?? [];

        if (! in_array($status, $allowed, true)) {
            return back()->withErrors(['status' => 'Invalid status transition.']);
        }

        $paraClinicRequest->update(['status' => $status]);

        return back()->with('success', 'Para clinic request status updated successfully');
    }

    /** @param  array<int, int|string>  $diagnosticTestIds */
    private function syncTests(ParaClinicRequest $paraClinicRequest, array $diagnosticTestIds): void
    {
        $paraClinicRequest->tests()->delete();

        $diagnosticTests = DiagnosticTest::whereIn('id', $diagnosticTestIds)->get();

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
