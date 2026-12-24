<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineDispensingRequest;
use App\Models\MedicineDispensing;
use App\Models\Patient;
use App\Services\BillingService;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MedicineDispensingController extends Controller
{
    public function __construct(private readonly BillingService $billing, private readonly StockService $stock) {}

    public function store(StoreMedicineDispensingRequest $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($request, $validated, $patient) {
            foreach ($validated['items'] as $index => $item) {
                $dispensing = $patient->medicineDispensings()->create([
                    'visit_id' => $validated['visit_id'] ?? null,
                    'medicine_id' => $item['medicine_id'],
                    'unit_id' => $item['unit_id'] ?? null,
                    'quantity' => $item['quantity'],
                    'notes' => $validated['notes'] ?? null,
                    'dispensed_at' => now(),
                    'dispensed_by' => auth()->id(),
                ]);

                $medicine = $dispensing->medicine()->firstOrFail();

                if (! $this->stock->dispense($dispensing, $request->user())) {
                    throw ValidationException::withMessages([
                        "items.$index.quantity" => "Not enough {$medicine->label} in stock.",
                    ]);
                }

                $this->billing->syncCharge($dispensing);
            }
        });

        return back()->with('success', 'Medicine dispensed successfully');
    }

    public function destroy(Request $request, Patient $patient, MedicineDispensing $medicineDispensing): RedirectResponse
    {
        abort_if($medicineDispensing->patient_id !== $patient->id, 404);

        DB::transaction(function () use ($request, $medicineDispensing) {
            $this->billing->removeCharge($medicineDispensing, $request->user());

            if (MedicineDispensing::whereKey($medicineDispensing->id)->delete() > 0) {
                $this->stock->returnDispensed($medicineDispensing, $request->user());
            }
        });

        return back()->with('success', 'Dispensing record deleted successfully');
    }
}
