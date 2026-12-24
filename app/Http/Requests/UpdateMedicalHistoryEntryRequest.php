<?php

namespace App\Http\Requests;

use App\Models\MedicalHistoryEntry;

class UpdateMedicalHistoryEntryRequest extends StoreMedicalHistoryEntryRequest
{
    protected function allowedSections(): array
    {
        $entry = MedicalHistoryEntry::where('patient_id', $this->route('patient')->id)
            ->findOrFail($this->route('entry'));

        return [$entry->section];
    }
}
