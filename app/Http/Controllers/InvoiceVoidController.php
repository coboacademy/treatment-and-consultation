<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReasonRequest;
use App\Models\Invoice;
use App\Models\Patient;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;

class InvoiceVoidController extends Controller
{
    public function __invoke(StoreReasonRequest $request, Patient $patient, Invoice $invoice, BillingService $billing): RedirectResponse
    {
        abort_unless($invoice->patient_id === $patient->id, 404);

        $billing->voidInvoice($invoice, $request->user(), $request->validated('reason'));

        return back()->with('success', "Invoice {$invoice->number} voided successfully");
    }
}
