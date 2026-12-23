<?php

namespace App\Http\Requests;

use App\Enums\Permission;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoleRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('roles', 'name')],
            'permissions' => ['required', 'array', 'list'],
            'permissions.*' => ['string', 'distinct', Rule::enum(Permission::class)->only(Permission::assignable())],
        ];
    }

    public function messages(): array
    {
        return [
            'permissions.required' => 'Select at least one permission.',
        ];
    }
}
