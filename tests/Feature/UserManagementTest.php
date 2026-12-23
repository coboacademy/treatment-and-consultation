<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create(['name' => 'Main Admin']);
    }

    private function roleId(string $name): int
    {
        return Role::findByName($name)->id;
    }

    public function test_list_is_filtered_by_name_or_email(): void
    {
        User::factory()->create(['name' => 'Sok Dara', 'email' => 'dara@clinic.test'])->assignRole('Nurse');

        foreach (['Sok', 'dara@clinic'] as $search) {
            $this->actingAs($this->admin)->get(route('settings.users.index', ['search' => $search]))
                ->assertInertia(fn (Assert $page) => $page
                    ->component('users/index')
                    ->has('users.data', 1)
                    ->where('users.data.0.name', 'Sok Dara')
                    ->where('users.data.0.is_active', true)
                    ->where('users.data.0.roles.0.name', 'Nurse')
                    ->missing('users.data.0.password'));
        }
    }

    public function test_created_user_can_log_in_with_the_given_roles(): void
    {
        $this->actingAs($this->admin)->post(route('settings.users.store'), [
            'name' => 'Sok Dara',
            'email' => 'dara@clinic.test',
            'password' => 'secret-password',
            'password_confirmation' => 'secret-password',
            'roles' => [$this->roleId('Nurse'), $this->roleId('Receptionist')],
        ])->assertSessionHas('success', 'User created successfully');

        $user = User::firstWhere('email', 'dara@clinic.test');
        $this->assertEqualsCanonicalizing(['Nurse', 'Receptionist'], $user->getRoleNames()->all());
        $this->assertTrue($user->can('update_billing') && $user->can('administer_medication'));

        $this->post(route('logout'));
        $this->post(route('login'), ['email' => 'dara@clinic.test', 'password' => 'secret-password']);
        $this->assertAuthenticatedAs($user);
    }

    public static function invalidUsers(): array
    {
        return [
            'no name' => [['name' => ''], 'name'],
            'email taken' => [['email' => 'taken@clinic.test'], 'email'],
            'password not confirmed' => [['password_confirmation' => 'other'], 'password'],
            'no roles' => [['roles' => []], 'roles'],
            'unknown role' => [['roles' => [9999]], 'roles.0'],
        ];
    }

    #[DataProvider('invalidUsers')]
    public function test_user_is_validated(array $input, string $field): void
    {
        User::factory()->create(['email' => 'taken@clinic.test']);

        $this->actingAs($this->admin)->post(route('settings.users.store'), [
            'name' => 'New', 'email' => 'new@clinic.test', 'password' => 'secret-password',
            'password_confirmation' => 'secret-password', 'roles' => [$this->roleId('Nurse')], ...$input,
        ])->assertSessionHasErrors($field);

        $this->assertDatabaseMissing('users', ['email' => 'new@clinic.test']);
    }

    public function test_roles_can_be_replaced(): void
    {
        $user = User::factory()->create()->assignRole('Nurse');

        $this->actingAs($this->admin)->put(route('settings.users.update', $user), ['roles' => [$this->roleId('Doctor')]])
            ->assertSessionHas('success', 'User updated successfully');

        $this->assertSame(['Doctor'], $user->fresh()->getRoleNames()->all());
    }

    public function test_last_active_admin_keeps_the_role_and_the_account(): void
    {
        // A deactivated Admin cannot take over, so it does not count.
        User::factory()->admin()->create()->forceFill(['deactivated_at' => now()])->save();
        $this->actingAs($this->admin);

        $this->put(route('settings.users.update', $this->admin), ['roles' => [$this->roleId('Nurse')]])
            ->assertSessionHasErrors('roles');
        $this->patch(route('settings.users.status', $this->admin), ['is_active' => false])
            ->assertSessionHas('error');
        $this->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertSessionHasErrors('password');

        $this->assertAuthenticatedAs($this->admin);
        $this->assertTrue($this->admin->fresh()->isAdmin() && $this->admin->fresh()->isActive());
    }

    public function test_admin_can_step_down_when_another_admin_is_active(): void
    {
        User::factory()->admin()->create();

        $this->actingAs($this->admin)->put(route('settings.users.update', $this->admin), ['roles' => [$this->roleId('Nurse')]])
            ->assertSessionHasNoErrors();
        $this->assertFalse($this->admin->fresh()->isAdmin());
    }

    public function test_deactivated_user_is_signed_out_and_cannot_log_in_until_activated(): void
    {
        $user = User::factory()->create()->assignRole('Nurse');
        $login = fn (string $password = 'password') => $this->post(route('login'), ['email' => $user->email, 'password' => $password]);

        $this->actingAs($this->admin)->patch(route('settings.users.status', $user), ['is_active' => false])
            ->assertSessionHas('success', 'User deactivated successfully');

        // An open session ends on its next request, for reads and writes.
        $this->actingAs($user->fresh())->get(route('patients.index'))->assertRedirect(route('login'));
        $this->assertGuest();
        $this->actingAs($user->fresh())->post(route('settings.units.store'))->assertRedirect(route('login'));
        $this->assertGuest();

        $login()->assertSessionHasErrors(['email' => 'This account is deactivated. Please contact an administrator.']);
        $login('wrong')->assertSessionHasErrors(['email' => trans('auth.failed')]);
        $this->assertGuest();

        $this->actingAs($this->admin)->patch(route('settings.users.status', $user), ['is_active' => true]);
        $this->post(route('logout'));
        $login();
        $this->assertAuthenticatedAs($user);
    }

    public function test_migration_makes_existing_users_admin_only_once(): void
    {
        $migration = require database_path('migrations/2026_12_23_000003_make_existing_users_admin.php');
        $user = User::factory()->create();

        $migration->up();
        $this->assertFalse($user->fresh()->isAdmin());

        DB::table('model_has_roles')->delete();
        $migration->up();
        $this->assertTrue($user->fresh()->isAdmin());
    }
}
