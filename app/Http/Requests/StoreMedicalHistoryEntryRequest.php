<?php

namespace App\Http\Requests;

use App\Models\MedicalHistoryEntry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMedicalHistoryEntryRequest extends FormRequest
{
    public function rules(): array
    {
        $section = $this->string('section')->toString();

        return [
            'section' => ['required', 'string', Rule::in($this->allowedSections())],
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required_if:section,conditions,vaccinations', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'status' => ['required', Rule::in(MedicalHistoryEntry::STATUSES[$section] ?? [])],
            'severity' => ['nullable', 'in:mild,moderate,severe,critical', 'prohibited_unless:section,conditions,allergies'],
            'clinician' => ['nullable', 'string', 'max:255'],
            'source' => ['required', 'in:external,reported,clinic'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ];
    }

    /**
     * @return array<int, string>
     */
    protected function allowedSections(): array
    {
        return array_keys(MedicalHistoryEntry::STATUSES);
    }
}
