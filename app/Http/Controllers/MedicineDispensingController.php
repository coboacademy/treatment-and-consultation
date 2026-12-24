<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineDispensingRequest;
use App\Models\MedicineDispensing;
use App\Models\Patient;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MedicineDispensingController extends Controller
{
    public function __construct(private readonly BillingService $billing) {}

    public function store(StoreMedicineDispensingRequest $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $patient) {
            foreach ($validated['items'] as $item) {
                $dispensing = $patient->medicineDispensings()->create([
                    'visit_id' => $validated['visit_id'] ?? null,
                    'medicine_id' => $item['medicine_id'],
                    'unit_id' => $item['unit_id'] ?? null,
                    'quantity' => $item['quantity'],
                    'notes' => $validated['notes'] ?? null,
                    'dispensed_at' => now(),
                    'dispensed_by' => auth()->id(),
                ]);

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
            $medicineDispensing->delete();
        });

        return back()->with('success', 'Dispensing record deleted successfully');
    }
}
