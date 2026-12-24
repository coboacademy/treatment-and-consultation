<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePaymentRequest;
use App\Models\Invoice;
use App\Models\Patient;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;

class PaymentController extends Controller
{
    public function store(StorePaymentRequest $request, Patient $patient, Invoice $invoice, BillingService $billing): RedirectResponse
    {
        abort_unless($invoice->patient_id === $patient->id, 404);

        $billing->recordPayment($invoice, $request->user(), $request->validated());

        return back()->with('success', 'Payment recorded successfully');
    }
}
