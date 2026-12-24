<?php

namespace Tests\Feature;

use App\Enums\Permission;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RoleManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    public function test_list_shows_roles_and_only_assignable_permissions(): void
    {
        $this->get(route('settings.roles.index', ['search' => 'Nur']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('roles/index')
                ->has('roles.data', 1)
                ->where('roles.data.0.name', 'Nurse')
                ->where('permissionGroups', fn ($groups) => $groups->pluck('permissions')->flatten(1)->pluck('value')->all()
                    === array_column(Permission::assignable(), 'value')));
    }

    public function test_role_changes_take_effect_for_its_users(): void
    {
        $this->post(route('settings.roles.store'), ['name' => 'Cashier', 'permissions' => ['view_patient']])
            ->assertRedirect(route('settings.roles.index'))
            ->assertSessionHas('success', 'Role created successfully');

        $role = Role::findByName('Cashier');
        $cashier = User::factory()->create()->assignRole($role);
        $this->assertTrue($cashier->can('view_patient'));

        $this->put(route('settings.roles.update', $role), ['name' => 'Accountant', 'permissions' => ['view_billing']])
            ->assertSessionHas('success', 'Role updated successfully');

        $this->assertSame('Accountant', $role->fresh()->name);
        $this->assertSame(['view_billing'], $cashier->fresh()->permissionNames());
    }

    public static function invalidRoles(): array
    {
        return [
            'no name' => [['name' => ''], 'name'],
            'name taken' => [['name' => 'Doctor'], 'name'],
            'no permissions' => [['permissions' => []], 'permissions'],
            'unknown permission' => [['permissions' => ['fly_rocket']], 'permissions.0'],
            'manage roles' => [['permissions' => ['manage_role']], 'permissions.0'],
            'manage users' => [['permissions' => ['view_patient', 'manage_user']], 'permissions.1'],
        ];
    }

    #[DataProvider('invalidRoles')]
    public function test_role_is_validated(array $input, string $field): void
    {
        $this->post(route('settings.roles.store'), ['name' => 'Cashier', 'permissions' => ['view_patient'], ...$input])
            ->assertSessionHasErrors($field);

        $this->assertDatabaseMissing('roles', ['name' => 'Cashier']);
    }

    public function test_admin_role_cannot_be_changed_or_deleted(): void
    {
        $admin = Role::findByName(Role::ADMIN);

        $this->put(route('settings.roles.update', $admin), ['name' => 'Boss', 'permissions' => ['view_patient']])->assertForbidden();
        $this->delete(route('settings.roles.destroy', $admin))->assertForbidden();

        $this->assertSame(Role::ADMIN, $admin->fresh()->name);
    }

    public function test_role_in_use_cannot_be_deleted(): void
    {
        $nurse = Role::findByName('Nurse');
        $user = User::factory()->create()->assignRole($nurse);

        $this->delete(route('settings.roles.destroy', $nurse))->assertSessionHas('error');
        $this->assertModelExists($nurse);

        $user->syncRoles('Doctor');
        $this->delete(route('settings.roles.destroy', $nurse))->assertSessionHas('success', 'Role deleted successfully');
        $this->assertModelMissing($nurse);
    }

    public function test_seeding_again_keeps_changes_made_by_an_admin(): void
    {
        Role::findByName('Doctor')->syncPermissions('view_patient');
        Role::findByName('Pharmacist')->delete();

        $this->seed(RoleSeeder::class);

        $this->assertSame(['view_patient'], Role::findByName('Doctor')->permissions->pluck('name')->all());
        $this->assertDatabaseMissing('roles', ['name' => 'Pharmacist']);
        $this->assertDatabaseCount('permissions', count(Permission::assignable()));
    }

    public function test_removed_vaccine_permissions_leave_existing_roles_otherwise_unchanged(): void
    {
        $migration = require database_path('migrations/2026_12_24_000003_remove_unused_vaccine_permissions.php');
        $migration->down();

        $pharmacist = Role::findByName('Pharmacist');
        $kept = $pharmacist->permissions->pluck('name')->all();
        $pharmacist->givePermissionTo('view_vaccine_lot', 'delete_vaccine_package', 'delete_vaccination');
        $this->assertCount(count($kept) + 3, $pharmacist->fresh()->permissions);

        $migration->up();

        $this->assertEqualsCanonicalizing($kept, $pharmacist->fresh()->permissions->pluck('name')->all());
        $this->assertDatabaseMissing('permissions', ['name' => 'view_vaccine_lot']);
        $this->assertDatabaseCount('role_has_permissions', DB::table('role_has_permissions')
            ->whereIn('permission_id', DB::table('permissions')->select('id'))->count());
    }
}
