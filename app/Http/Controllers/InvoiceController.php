<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreInvoiceRequest;
use App\Models\Patient;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;

class InvoiceController extends Controller
{
    public function store(StoreInvoiceRequest $request, Patient $patient, BillingService $billing): RedirectResponse
    {
        $invoice = $billing->createInvoice(
            $patient,
            $request->user(),
            $request->validated('charge_ids'),
            (float) $request->validated('discount'),
            $request->validated('discount_reason'),
        );

        return back()->with('success', "Invoice {$invoice->number} created successfully");
    }
}
