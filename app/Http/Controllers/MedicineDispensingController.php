<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineDispensingRequest;
use App\Models\MedicineDispensing;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class MedicineDispensingController extends Controller
{
    public function store(StoreMedicineDispensingRequest $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $patient) {
            foreach ($validated['items'] as $item) {
                $patient->medicineDispensings()->create([
                    'visit_id' => $validated['visit_id'] ?? null,
                    'medicine_id' => $item['medicine_id'],
                    'unit_id' => $item['unit_id'] ?? null,
                    'quantity' => $item['quantity'],
                    'notes' => $validated['notes'] ?? null,
                    'dispensed_at' => now(),
                    'dispensed_by' => auth()->id(),
                ]);
            }
        });

        return back()->with('success', 'Medicine dispensed successfully');
    }

    public function destroy(Patient $patient, MedicineDispensing $medicineDispensing): RedirectResponse
    {
        abort_if($medicineDispensing->patient_id !== $patient->id, 404);

        $medicineDispensing->delete();

        return back()->with('success', 'Dispensing record deleted successfully');
    }
}
