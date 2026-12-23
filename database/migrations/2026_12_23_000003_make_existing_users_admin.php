<?php

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Create the starting roles, and make every existing user Admin so nobody is locked out.
     */
    public function up(): void
    {
        (new RoleSeeder)->run();

        // Never promote anyone once roles are in use, even if this migration runs again.
        if (DB::table('model_has_roles')->exists()) {
            return;
        }

        User::query()->each(fn (User $user) => $user->assignRole(Role::ADMIN));
    }

    /**
     * Roles and assignments are removed with the permission tables.
     */
    public function down(): void
    {
        //
    }
};
