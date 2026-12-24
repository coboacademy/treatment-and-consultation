<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class SupplierTest extends TestCase
{
    use RefreshDatabase;

    private const PERMISSIONS = ['view_supplier', 'create_supplier', 'update_supplier', 'delete_supplier'];

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('settings.suppliers.index'))->assertRedirectToRoute('login');
    }

    public static function searches(): array
    {
        return ['name' => ['Alp'], 'phone number' => ['012 345']];
    }

    #[DataProvider('searches')]
    public function test_list_is_filtered_by_search(string $search): void
    {
        $this->actingAsPharmacist();
        Supplier::create(['name' => 'Alpha Pharma', 'phone_number' => '012 345 678']);
        Supplier::create(['name' => 'Beta Medical', 'phone_number' => '099 111 222']);

        $this->get(route('settings.suppliers.index', ['search' => $search]))
            ->assertInertia(fn (Assert $page) => $page
                ->component('suppliers/index')
                ->where('search', $search)
                ->has('suppliers.data', 1)
                ->where('suppliers.data.0.name', 'Alpha Pharma'));
    }

    public function test_pharmacist_can_create_update_and_delete_a_supplier(): void
    {
        $this->actingAsPharmacist();
        $details = [
            'name' => 'Alpha Pharma',
            'phone_number' => '012 345 678',
            'address' => 'Phnom Penh',
            'notes' => 'Delivers on Monday',
        ];

        $this->post(route('settings.suppliers.store'), $details)
            ->assertRedirectToRoute('settings.suppliers.index')
            ->assertSessionHas('success', 'Supplier created successfully');

        $supplier = Supplier::sole();
        $this->assertSame($details, $supplier->only(array_keys($details)));

        $this->put(route('settings.suppliers.update', $supplier), [...$details, 'phone_number' => '', 'notes' => 'Closed on Sunday'])
            ->assertRedirectToRoute('settings.suppliers.index')
            ->assertSessionHas('success', 'Supplier updated successfully');

        $supplier->refresh();
        $this->assertNull($supplier->phone_number);
        $this->assertSame('Closed on Sunday', $supplier->notes);

        $this->delete(route('settings.suppliers.destroy', $supplier))
            ->assertRedirectToRoute('settings.suppliers.index')
            ->assertSessionHas('success', 'Supplier deleted successfully');

        $this->assertModelMissing($supplier);
    }

    public function test_only_the_name_is_required(): void
    {
        $this->actingAsPharmacist();

        $this->post(route('settings.suppliers.store'), ['name' => ''])
            ->assertSessionHasErrors(['name']);
        $this->assertSame(0, Supplier::count());

        $this->post(route('settings.suppliers.store'), ['name' => 'Alpha Pharma'])
            ->assertSessionHasNoErrors();
        $this->assertSame('Alpha Pharma', Supplier::sole()->name);
    }

    public function test_name_must_be_unique(): void
    {
        $this->actingAsPharmacist();
        Supplier::create(['name' => 'Alpha Pharma']);
        $supplier = Supplier::create(['name' => 'Beta Medical']);

        $this->post(route('settings.suppliers.store'), ['name' => 'Alpha Pharma'])
            ->assertSessionHasErrors('name');
        $this->put(route('settings.suppliers.update', $supplier), ['name' => 'Alpha Pharma'])
            ->assertSessionHasErrors('name');

        $this->assertSame(2, Supplier::count());
        $this->assertSame('Beta Medical', $supplier->refresh()->name);
    }

    public function test_each_action_needs_its_own_permission(): void
    {
        $this->actingAs(User::factory()->create()->givePermissionTo('view_supplier'));
        $supplier = Supplier::create(['name' => 'Alpha Pharma']);

        $this->get(route('settings.suppliers.index'))->assertOk();
        $this->post(route('settings.suppliers.store'), ['name' => 'Beta Medical'])->assertForbidden();
        $this->put(route('settings.suppliers.update', $supplier), ['name' => 'Beta Medical'])->assertForbidden();
        $this->delete(route('settings.suppliers.destroy', $supplier))->assertForbidden();

        $this->assertSame('Alpha Pharma', Supplier::sole()->name);
    }

    public function test_existing_pharmacist_gets_supplier_permissions_and_other_roles_do_not_change(): void
    {
        $migration = require database_path('migrations/2026_12_24_000022_add_supplier_permissions.php');
        $before = $this->permissionsByRole();

        $migration->down();
        $this->assertFalse(Permission::whereIn('name', self::PERMISSIONS)->exists());

        $migration->up();

        $after = $this->permissionsByRole();
        $this->assertSame($before, $after);
        $this->assertSame([], array_diff(self::PERMISSIONS, $after['Pharmacist']));
        $this->assertSame([], array_intersect(self::PERMISSIONS, $after['Doctor']));
    }

    private function actingAsPharmacist(): void
    {
        $this->actingAs(User::factory()->create()->assignRole('Pharmacist'));
    }

    /**
     * @return array<string, list<string>>
     */
    private function permissionsByRole(): array
    {
        return Role::with('permissions')->get()->mapWithKeys(fn (Role $role) => [
            $role->name => $role->permissions->pluck('name')->sort()->values()->all(),
        ])->all();
    }
}
