<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('users/index', [
            'users' => User::query()
                ->whereKeyNot($request->user()->getKey())
                ->with('roles:id,name')
                ->when($search, fn ($query) => $query->where(fn ($query) => $query
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")))
                ->orderBy('name')
                ->orderBy('id')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_active' => $user->isActive(),
                    'role' => $user->roles->first()?->only(['id', 'name']),
                    'created_at' => $user->created_at,
                ]),
            'roles' => Role::query()->orderBy('name')->get(['id', 'name']),
            'search' => $search,
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            User::create($request->safe()->only(['name', 'email', 'password']))
                ->syncRoles(Role::query()->findOrFail($request->validated('role_id')));
        });

        return redirect()->route('settings.users.index')
            ->with('success', 'User created successfully');
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $role = Role::query()->findOrFail($request->validated('role_id'));
        $email = $request->validated('email');

        DB::transaction(function () use ($user, $role, $email) {
            if (! $role->isAdmin() && $user->isLastActiveAdmin()) {
                throw ValidationException::withMessages([
                    'role_id' => 'This is the last active Admin. Give another user the Admin role first.',
                ]);
            }

            if ($email !== null && $email !== $user->email) {
                $user->email = $email;
                $user->email_verified_at = null;
                $user->save();
            }

            $user->syncRoles($role);
        });

        return redirect()->route('settings.users.index')
            ->with('success', 'User updated successfully');
    }
}
