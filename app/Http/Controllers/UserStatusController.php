<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateUserStatusRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class UserStatusController extends Controller
{
    public function __invoke(UpdateUserStatusRequest $request, User $user): RedirectResponse
    {
        $isActive = $request->validated('is_active');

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
