<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineOpeningStockRequest;
use App\Models\Medicine;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;

class MedicineOpeningStockController extends Controller
{
    public function __invoke(StoreMedicineOpeningStockRequest $request, Medicine $medicine, StockService $stock): RedirectResponse
    {
        $stock->addOpeningStock($medicine, $request->validated(), $request->user());

        return back()->with('success', 'Opening stock added successfully');
    }
}
