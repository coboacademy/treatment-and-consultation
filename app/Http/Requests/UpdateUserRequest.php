<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'roles' => ['required', 'array', 'list'],
            'roles.*' => ['integer', 'distinct', Rule::exists('roles', 'id')],
        ];
    }

    public function messages(): array
    {
        return [
            'roles.required' => 'Select at least one role.',
        ];
    }
}
