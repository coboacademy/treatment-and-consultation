<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReasonRequest;
use App\Models\Purchase;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;

class PurchaseVoidController extends Controller
{
    public function __invoke(StoreReasonRequest $request, Purchase $purchase, StockService $stock): RedirectResponse
    {
        $stock->voidPurchase($purchase, $request->user(), $request->validated('reason'));

        return back()->with('success', "Purchase #{$purchase->id} voided successfully");
    }
}
