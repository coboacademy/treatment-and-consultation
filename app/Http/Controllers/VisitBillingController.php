<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateVisitBillingRequest;
use App\Models\Visit;
use Illuminate\Http\RedirectResponse;

class VisitBillingController extends Controller
{
    public function show(Visit $visit): RedirectResponse
    {
        $summary = $visit->billingSummary();

        return back()->with('billingData', array_merge($summary, [
            'visit_id' => $visit->id,
        ]));
    }

    public function update(UpdateVisitBillingRequest $request, Visit $visit): RedirectResponse
    {
        $validated = $request->validated();

        $summary = $visit->billingSummary();
        $fee = $summary['fee'];
        $paidAmount = $validated['paid_amount'] ?? $visit->paid_amount;

        if ($paidAmount >= $fee && $fee > 0) {
            $validated['payment_status'] = 'Paid';
        } elseif ($paidAmount > 0 && $paidAmount < $fee) {
            $validated['payment_status'] = 'Partial';
        } elseif ($paidAmount <= 0 && $fee > 0) {
            $validated['payment_status'] = 'Unpaid';
        }

        $visit->update([
            'fee' => $fee,
            'paid_amount' => $paidAmount,
            'payment_status' => $validated['payment_status'] ?? $visit->payment_status,
            'payment_date' => $paidAmount > 0 ? now() : null,
        ]);

        return back()->with('success', 'Billing updated successfully');
    }
}
