<?php

namespace App\Http\Controllers;

use App\Enums\StockAdjustmentReason;
use App\Http\Requests\StoreStockAdjustmentRequest;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class StockAdjustmentController extends Controller
{
    public function __invoke(StoreStockAdjustmentRequest $request, Medicine $medicine, MedicineBatch $batch, StockService $stock): RedirectResponse
    {
        $isAdjusted = $stock->adjust(
            $batch,
            $request->signedQuantity(),
            StockAdjustmentReason::from($request->validated('reason')),
            $request->validated('note'),
            $request->user(),
        );

        if (! $isAdjusted) {
            $remaining = trim("{$batch->refresh()->remaining_quantity} {$medicine->unit?->name}");

            throw ValidationException::withMessages([
                'quantity' => "You cannot remove more than is left in this batch ({$remaining}).",
            ]);
        }

        return back()->with('success', 'Stock adjusted successfully');
    }
}
