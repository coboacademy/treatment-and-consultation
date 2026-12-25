<?php

namespace Tests\Feature;

use App\Enums\Permission;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\DefaultAdminSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission as PermissionModel;
use Tests\TestCase;

class DefaultAdminSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_standalone_seeder_creates_one_admin_and_preserves_its_password_on_rerun(): void
    {
        $password = Str::random(20);

        $this->artisan('db:seed', ['--class' => DefaultAdminSeeder::class])
            ->expectsQuestion('Password for admin@example.com', $password)
            ->assertSuccessful();

        $admin = User::sole();
        $this->assertSame('admin@example.com', $admin->email);
        $this->assertTrue($admin->isAdmin());
        $this->assertTrue(Hash::check($password, $admin->password));
        $this->assertDatabaseCount('units', 0);

        $this->artisan('db:seed', ['--class' => DefaultAdminSeeder::class, '--no-interaction' => true])
            ->assertSuccessful();

        $this->assertDatabaseCount('users', 1);
        $this->assertSame($admin->password, $admin->fresh()->password);
    }

    public function test_main_seeder_runs_role_seeder_and_keeps_an_existing_admin(): void
    {
        $this->app->useStoragePath(Storage::fake('seed-settings')->path(''));
        $admin = User::factory()->admin()->create();
        $permission = Permission::ViewPatient->value;
        PermissionModel::findByName($permission)->delete();

        $this->artisan('db:seed', ['--no-interaction' => true])
            ->expectsOutputToContain(RoleSeeder::class)
            ->assertSuccessful();

        $this->assertDatabaseCount('users', 1);
        $this->assertTrue(User::role(Role::ADMIN)->sole()->is($admin));
        $this->assertDatabaseHas('medicine_instructions', ['name' => 'មុនបាយ']);
        $this->assertDatabaseHas('medication_routes', ['name' => 'PO (Oral)']);
        $this->assertDatabaseHas('units', ['name' => 'tablet']);
        $this->assertDatabaseHas('diagnostic_tests', ['name' => 'CBC']);
        $this->assertDatabaseHas('permissions', ['name' => $permission, 'guard_name' => 'web']);
        $this->assertDatabaseCount('medicines', 0);
        $this->assertDatabaseCount('vaccines', 0);
    }
}
