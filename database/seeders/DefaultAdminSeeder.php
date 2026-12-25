<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use RuntimeException;

class DefaultAdminSeeder extends Seeder
{
    private const EMAIL = 'admin@example.com';

    public function run(): void
    {
        if (User::query()->active()->role(Role::ADMIN)->exists()) {
            return;
        }

        if (User::query()->where('email', self::EMAIL)->exists()) {
            throw new RuntimeException('The default admin email is already in use.');
        }

        $password = $this->command?->secret('Password for '.self::EMAIL, false);

        Validator::make(['password' => $password], [
            'password' => ['required', 'string', Password::defaults()],
        ])->validate();

        DB::transaction(function () use ($password): void {
            $user = User::firstOrCreate(
                ['email' => self::EMAIL],
                ['name' => Role::ADMIN, 'password' => $password],
            );

            if ($user->wasRecentlyCreated) {
                $user->assignRole(Role::ADMIN);
            }
        }, attempts: 3);
    }
}
