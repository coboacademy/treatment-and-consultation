<?php

namespace Tests\Feature;

use App\Enums\Permission;
use App\Models\DiagnosticTest;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RoutePermissionTest extends TestCase
{
    use RefreshDatabase;

    /** Open to any signed-in user, or checked in the controller (autocomplete). */
    private const WITHOUT_PERMISSION = [
        'help',
        'profile',
        'autocomplete/{model}',
        'verify-email',
        'verify-email/{id}/{hash}',
        'email/verification-notification',
        'confirm-password',
        'password',
        'logout',
    ];

    public function test_every_signed_in_route_has_a_known_permission(): void
    {
        $routes = collect(Route::getRoutes()->getRoutes())
            ->filter(fn (RoutingRoute $route) => in_array('auth', $route->gatherMiddleware(), true));

        $this->assertGreaterThan(100, $routes->count());

        foreach ($routes as $route) {
            $permissions = collect($route->gatherMiddleware())
                ->filter(fn (string $middleware) => Str::startsWith($middleware, 'can:'))
                ->map(fn (string $middleware) => Str::after($middleware, 'can:'));

            $label = implode('|', $route->methods()).' '.$route->uri();

            if (in_array($route->uri(), self::WITHOUT_PERMISSION, true)) {
                $this->assertEmpty($permissions, "$label is listed as open but has a permission.");

                continue;
            }

            $this->assertNotEmpty($permissions, "$label has no permission.");

            foreach ($permissions as $permission) {
                $this->assertNotNull(Permission::tryFrom($permission), "$label uses unknown permission $permission.");
            }
        }
    }

    public function test_only_login_and_static_routes_are_public(): void
    {
        $publicUris = collect(Route::getRoutes()->getRoutes())
            ->filter(fn (RoutingRoute $route) => Str::startsWith($route->getActionName(), 'App\\') || $route->uri() === '/')
            ->reject(fn (RoutingRoute $route) => array_intersect(['auth', 'guest'], $route->gatherMiddleware()) !== [])
            ->map(fn (RoutingRoute $route) => $route->uri())
            ->values()
            ->all();

        $this->assertSame(['/'], $publicUris);
    }

    public function test_every_assignable_permission_is_listed_once_and_mirrored_in_typescript(): void
    {
        $assignable = array_column(Permission::assignable(), 'value');
        $adminOnly = ['manage_role', 'manage_user', 'view_component'];
        $all = array_column(Permission::cases(), 'value');

        $this->assertSame($assignable, array_unique($assignable));
        $this->assertEqualsCanonicalizing($all, [...$adminOnly, ...$assignable]);

        preg_match_all("/'([a-z_]+)'/", file_get_contents(resource_path('js/types/permission.ts')), $matches);
        $this->assertEqualsCanonicalizing($all, $matches[1]);
    }

    public static function roleAccess(): array
    {
        $open = ['dashboard', 'patients.index'];
        $pages = [
            'Doctor' => ['vaccination.index'],
            'Nurse' => ['vaccination.index'],
            'Receptionist' => ['appointments.index'],
            'Pharmacist' => ['medicines.index', 'vaccination.inventory.index'],
        ];

        return collect($pages)
            ->map(fn (array $extra, string $role) => [$role, [...$open, ...$extra]])
            ->all();
    }

    #[DataProvider('roleAccess')]
    public function test_starting_roles_open_only_their_pages(string $role, array $allowed): void
    {
        $user = User::factory()->create()->assignRole($role);
        $pages = [
            'dashboard', 'patients.index', 'appointments.index', 'medicines.index', 'vaccines.index',
            'vaccination.index', 'vaccination.inventory.index', 'settings.categories.index', 'settings.units.index',
            'routes.index', 'medicine-instructions.index', 'diagnostic-tests.index', 'settings.vaccine-packages.index',
            'settings.roles.index', 'settings.users.index',
        ];

        foreach ($pages as $page) {
            $status = $this->actingAs($user)->get(route($page))->status();

            $this->assertSame(in_array($page, $allowed, true) ? 200 : 403, $status, "$role on $page");
        }
    }

    /** Requests that pass the permission check then fail validation, so 302 means "allowed". */
    public static function roleActions(): array
    {
        return [
            'create patient' => ['post', 'patients.store', ['Doctor', 'Receptionist']],
            'delete patient' => ['delete', 'patients.destroy', []],
            'record history' => ['post', 'patients.medical-history.store', ['Doctor']],
            'start visit' => ['post', 'patients.visits.store', ['Doctor', 'Receptionist']],
            'write consultation' => ['post', 'patients.consultations.store', ['Doctor']],
            'write prescription' => ['post', 'patients.prescriptions.store', ['Doctor']],
            'order medication' => ['post', 'patients.medications.store', ['Doctor']],
            'request test' => ['post', 'para-clinic-requests.store', ['Doctor']],
            'dispense medicine' => ['post', 'patients.dispensings.store', ['Pharmacist']],
            'record surveillance' => ['post', 'patients.surveillance.store', ['Nurse']],
            'record vaccination' => ['post', 'patients.vaccinations.store', ['Nurse']],
            'create appointment' => ['post', 'appointments.store', ['Receptionist']],
            'create medicine' => ['post', 'medicines.store', ['Pharmacist']],
            'receive vaccine stock' => ['post', 'vaccination.inventory.store', ['Pharmacist']],
            'change settings' => ['post', 'settings.units.store', []],
            'create user' => ['post', 'settings.users.store', []],
            'create role' => ['post', 'settings.roles.store', []],
        ];
    }

    #[DataProvider('roleActions')]
    public function test_starting_roles_can_do_only_their_actions(string $method, string $routeName, array $allowedRoles): void
    {
        foreach (['Doctor', 'Nurse', 'Receptionist', 'Pharmacist', 'Admin'] as $role) {
            $user = User::factory()->create()->assignRole($role);
            $patient = Patient::factory()->create();
            $isAllowed = $role === 'Admin' || in_array($role, $allowedRoles, true);

            $status = $this->actingAs($user)->{$method}(route($routeName, $patient))->status();

            $this->assertSame($isAllowed ? 302 : 403, $status, "$role on $routeName");
        }
    }

    public function test_user_without_a_role_lands_on_help_and_sees_the_forbidden_page(): void
    {
        $user = User::factory()->create();

        $this->post(route('login'), ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect(route('help'));
        $this->get(route('login'))->assertRedirect(route('help'));
        $this->get(route('help'))->assertOk();
        $this->get(route('profile.edit'))->assertOk();
        $this->get(route('patients.index'))
            ->assertForbidden()
            ->assertInertia(fn (Assert $page) => $page
                ->component('errors/forbidden')
                ->where('auth.permissions', []));
    }

    public function test_only_permission_names_are_shared_with_the_page(): void
    {
        $user = User::factory()->create()->assignRole('Nurse');

        $this->actingAs($user)->get(route('help'))->assertInertia(fn (Assert $page) => $page
            ->has('auth.user', 4)
            ->where('auth.user.id', $user->id)
            ->where('auth.permissions', fn ($permissions) => $permissions->contains('administer_medication')
                && ! $permissions->contains('create_prescription')));

        $this->actingAs(User::factory()->admin()->create())->get(route('help'))
            ->assertInertia(fn (Assert $page) => $page->has('auth.permissions', count(Permission::cases())));
    }

    public function test_autocomplete_checks_the_requested_model(): void
    {
        Patient::factory()->create();
        DiagnosticTest::create(['name' => 'CBC', 'price' => 1]);
        $receptionist = User::factory()->create()->assignRole('Receptionist');
        $doctor = User::factory()->create()->assignRole('Doctor');

        $this->actingAs($receptionist)->getJson('/autocomplete/patient')->assertOk()->assertJsonCount(1);
        $this->actingAs($receptionist)->getJson('/autocomplete/DiagnosticTest')->assertForbidden();
        $this->actingAs($receptionist)->getJson('/autocomplete/user')->assertNotFound();
        $this->actingAs($doctor)->getJson('/autocomplete/DiagnosticTest')->assertOk()->assertJsonCount(1);
        $this->actingAs(User::factory()->create())->getJson('/autocomplete/patient')->assertForbidden();
    }
}
