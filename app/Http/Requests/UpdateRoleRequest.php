<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Validation\Rule;

class UpdateRoleRequest extends StoreRoleRequest
{
    public function authorize(): Response
    {
        return $this->route('role')->isAdmin()
            ? Response::deny('The Admin role cannot be changed.')
            : Response::allow();
    }

    public function rules(): array
    {
        return [
            ...parent::rules(),
            'name' => ['required', 'string', 'max:255', Rule::unique('roles', 'name')->ignore($this->route('role'))],
        ];
    }
}
