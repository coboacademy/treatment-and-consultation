<?php

namespace App\Http\Controllers;

use App\Models\MedicalHistoryEntry;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MedicalHistoryController extends Controller
{
    public function store(Request $request, Patient $patient): RedirectResponse
    {
        $entry = new MedicalHistoryEntry;
        $entry->patient_id = $patient->id;
        $entry->created_by = $request->user()->id;

        return $this->save($request, $entry);
    }

    public function update(Request $request, Patient $patient, int $entry): RedirectResponse
    {
        $record = MedicalHistoryEntry::where('patient_id', $patient->id)->findOrFail($entry);

        return $this->save($request, $record);
    }

    private function save(Request $request, MedicalHistoryEntry $entry): RedirectResponse
    {
        $sections = MedicalHistoryEntry::STATUSES;
        $section = $request->string('section')->toString();
        $data = $request->validate([
            'section' => ['required', 'string', Rule::in($entry->exists ? [$entry->section] : array_keys($sections))],
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required_if:section,conditions,vaccinations', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'status' => ['required', Rule::in($sections[$section] ?? [])],
            'severity' => ['nullable', 'in:mild,moderate,severe,critical', 'prohibited_unless:section,conditions,allergies'],
            'clinician' => ['nullable', 'string', 'max:255'],
            'source' => ['required', 'in:external,reported,clinic'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $entry->fill($data);
        $entry->updated_by = $request->user()->id;
        $entry->save();

        return back()->with('success', 'Medical history saved.');
    }
}
