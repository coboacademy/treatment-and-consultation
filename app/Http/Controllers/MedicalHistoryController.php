<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicalHistoryEntryRequest;
use App\Http\Requests\UpdateMedicalHistoryEntryRequest;
use App\Models\MedicalHistoryEntry;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;

class MedicalHistoryController extends Controller
{
    public function store(StoreMedicalHistoryEntryRequest $request, Patient $patient): RedirectResponse
    {
        $entry = new MedicalHistoryEntry;
        $entry->patient_id = $patient->id;
        $entry->created_by = $request->user()->id;

        return $this->save($request, $entry);
    }

    public function update(UpdateMedicalHistoryEntryRequest $request, Patient $patient, int $entry): RedirectResponse
    {
        $record = MedicalHistoryEntry::where('patient_id', $patient->id)->findOrFail($entry);

        return $this->save($request, $record);
    }

    private function save(StoreMedicalHistoryEntryRequest $request, MedicalHistoryEntry $entry): RedirectResponse
    {
        $entry->fill($request->validated());
        $entry->updated_by = $request->user()->id;
        $entry->save();

        return back()->with('success', 'Medical history saved successfully');
    }
}
