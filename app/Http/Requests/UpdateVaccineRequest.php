<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesVaccinePayload;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVaccineRequest extends FormRequest
{
    use ValidatesVaccinePayload;

    public function rules(): array
    {
        $vaccine = $this->route('vaccine');

        return array_merge(
            $this->vaccineRules([
                'required',
                'string',
                'min:2',
                'max:255',
                Rule::unique('vaccines', 'name')->ignore($vaccine),
            ]),
            [
                'age_rules.*.id' => [
                    'nullable',
                    'integer',
                    Rule::exists('vaccine_age_rules', 'id')->where('vaccine_id', $vaccine->id),
                ],
            ],
        );
    }
}
