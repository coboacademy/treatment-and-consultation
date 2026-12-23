<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Http\Requests\StoreRoleRequest;
use App\Http\Requests\UpdateRoleRequest;
use App\Models\Role;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('roles/index', [
            'roles' => Role::query()
                ->with('permissions:id,name')
                ->withCount('users')
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->orderBy('name')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Role $role) => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'is_admin' => $role->isAdmin(),
                    'users_count' => $role->users_count,
                    'permissions' => $role->permissions->pluck('name'),
                ]),
            'permissionGroups' => collect(Permission::groups())
                ->map(fn (array $permissions, string $label) => [
                    'label' => $label,
                    'permissions' => array_map(fn (Permission $permission) => [
                        'value' => $permission->value,
                        'label' => $permission->actionLabel(),
                    ], $permissions),
                ])
                ->values(),
            'search' => $search,
        ]);
    }

    public function store(StoreRoleRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            Role::create(['name' => $request->validated('name')])
                ->syncPermissions($request->validated('permissions'));
        });

        return redirect()->route('settings.roles.index')
            ->with('success', 'Role created successfully');
    }

    public function update(UpdateRoleRequest $request, Role $role): RedirectResponse
    {
        DB::transaction(function () use ($request, $role) {
            $role->update(['name' => $request->validated('name')]);
            $role->syncPermissions($request->validated('permissions'));
        });

        return redirect()->route('settings.roles.index')
            ->with('success', 'Role updated successfully');
    }

    public function destroy(Role $role): RedirectResponse
    {
        abort_if($role->isAdmin(), 403, 'The Admin role cannot be deleted.');

        $isDeleted = DB::transaction(function () use ($role) {
            // Locked so the role cannot be assigned between the check and the delete.
            Role::query()->whereKey($role->id)->lockForUpdate()->first();

            if ($role->users()->exists()) {
                return false;
            }

            return $role->delete();
        });

        if (! $isDeleted) {
            return redirect()->route('settings.roles.index')
                ->with('error', 'This role is still assigned to users. Give them another role first.');
        }

        return redirect()->route('settings.roles.index')
            ->with('success', 'Role deleted successfully');
    }
}
