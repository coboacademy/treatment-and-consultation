<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateMedicineStockRequest;
use App\Models\Medicine;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class MedicineStockController extends Controller
{
    public function __invoke(UpdateMedicineStockRequest $request, Medicine $medicine): RedirectResponse
    {
        if (! $medicine->adjustStock((float) $request->validated('change'))) {
            throw ValidationException::withMessages([
                'change' => 'You cannot remove more than the quantity in stock.',
            ]);
        }

        return redirect()->route('medicines.index')
            ->with('success', 'Stock updated successfully');
    }
}
