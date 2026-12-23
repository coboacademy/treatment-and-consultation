<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserStatusController extends Controller
{
    /**
     * Activate or deactivate a user. A deactivated user cannot log in, and
     * EnsureUserIsActive ends any session they still have.
     */
    public function __invoke(Request $request, User $user): RedirectResponse
    {
        $isActive = $request->validate([
            'is_active' => ['required', 'boolean'],
        ])['is_active'];

        $isChanged = DB::transaction(function () use ($user, $isActive) {
            if (! $isActive && $user->isLastActiveAdmin()) {
                return false;
            }

            return $user->forceFill(['deactivated_at' => $isActive ? null : now()])->save();
        });

        if (! $isChanged) {
            return redirect()->route('settings.users.index')
                ->with('error', 'This is the last active Admin. Give another user the Admin role first.');
        }

        return redirect()->route('settings.users.index')
            ->with('success', $isActive ? 'User activated successfully' : 'User deactivated successfully');
    }
}
