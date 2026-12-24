<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBillingReasonRequest;
use App\Models\Invoice;
use App\Models\Patient;
use App\Models\Payment;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;

class PaymentVoidController extends Controller
{
    public function __invoke(StoreBillingReasonRequest $request, Patient $patient, Invoice $invoice, Payment $payment, BillingService $billing): RedirectResponse
    {
        abort_unless($invoice->patient_id === $patient->id && $payment->invoice_id === $invoice->id, 404);

        $billing->voidPayment($invoice, $payment, $request->user(), $request->validated('reason'));

        return back()->with('success', 'Payment voided successfully');
    }
}
