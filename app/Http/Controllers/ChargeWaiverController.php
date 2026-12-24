<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBillingReasonRequest;
use App\Models\Charge;
use App\Models\Patient;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;

class ChargeWaiverController extends Controller
{
    public function store(StoreBillingReasonRequest $request, Patient $patient, Charge $charge, BillingService $billing): RedirectResponse
    {
        abort_unless($charge->patient_id === $patient->id, 404);

        $billing->waiveCharge($charge, $request->user(), $request->validated('reason'));

        return back()->with('success', 'Charge waived successfully');
    }

    public function destroy(Patient $patient, Charge $charge, BillingService $billing): RedirectResponse
    {
        abort_unless($charge->patient_id === $patient->id, 404);

        $billing->restoreCharge($charge);

        return back()->with('success', 'Charge returned to not invoiced');
    }
}
