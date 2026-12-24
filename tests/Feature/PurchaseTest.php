<?php

namespace Tests\Feature;

use App\Enums\StockMovementType;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\Purchase;
use App\Models\Role;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class PurchaseTest extends TestCase
{
    use RefreshDatabase;

    private User $pharmacist;

    private Supplier $supplier;

    private Medicine $medicine;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->pharmacist = User::factory()->create()->assignRole('Pharmacist');
        $this->supplier = Supplier::create(['name' => 'Alpha Pharma']);
        $this->medicine = Medicine::factory()->create(['unit_price' => 0.05]);
        $this->actingAs($this->pharmacist);
    }

    public function test_receiving_a_purchase_adds_one_batch_and_record_per_line(): void
    {
        $other = Medicine::factory()->create();

        $response = $this->receive([
            'total' => 1,
            'created_by' => 999,
            'lines' => [
                $this->line(['quantity' => 1, 'unit_cost' => 9]),
                $this->line(['batch_number' => '', 'expiry_date' => '2028-01-31', 'packs' => 1]),
                $this->line(['medicine_id' => $other->id, 'packs' => 3, 'units_per_pack' => 2.5, 'cost_per_pack' => 0]),
            ],
        ]);

        $purchase = Purchase::sole();
        $response->assertRedirectToRoute('purchases.show', $purchase)
            ->assertSessionHas('success', 'Purchase received successfully');
        $this->assertSame('2026-12-20', $purchase->received_date->toDateString());
        $this->assertSame('INV-1', $purchase->invoice_number);
        $this->assertSame('37.50', $purchase->total);
        $this->assertSame($this->pharmacist->id, $purchase->created_by);

        $batches = MedicineBatch::orderBy('id')->get();
        $this->assertSame([500.0, 100.0, 7.5], $batches->pluck('remaining_quantity')->all());
        $this->assertSame([0.0625, 0.0625, 0.0], $batches->pluck('unit_cost')->all());
        $this->assertSame(['B-1', null, 'B-1'], $batches->pluck('batch_number')->all());
        $this->assertSame([$this->medicine->id, $this->medicine->id, $other->id], $batches->pluck('medicine_id')->all());
        $this->assertSame('2028-01-31', $batches[1]->expiry_date->toDateString());

        $movements = StockMovement::orderBy('id')->get();
        $this->assertSame([500.0, 100.0, 7.5], $movements->pluck('quantity')->all());
        $this->assertSame($batches->pluck('id')->all(), $movements->pluck('medicine_batch_id')->all());
        $this->assertTrue($movements->every(fn (StockMovement $movement) => $movement->type === StockMovementType::Purchase
            && $movement->source->is($purchase)
            && $movement->user_id === $this->pharmacist->id));
        $this->assertEquals(0.05, $this->medicine->refresh()->unit_price);
    }

    public static function invalidPurchases(): array
    {
        return [
            'no supplier' => ['supplier_id', null],
            'unknown supplier' => ['supplier_id', 999],
            'no received date' => ['received_date', null],
            'future received date' => ['received_date', '2026-12-25'],
            'long invoice number' => ['invoice_number', str_repeat('a', 101)],
            'long notes' => ['notes', str_repeat('a', 1001)],
            'no lines' => ['lines', []],
        ];
    }

    #[DataProvider('invalidPurchases')]
    public function test_purchase_is_validated(string $field, mixed $value): void
    {
        $this->receive([$field => $value])->assertSessionHasErrors($field);

        $this->assertNothingSaved();
    }

    public static function invalidLines(): array
    {
        return [
            'no medicine' => ['medicine_id', null],
            'unknown medicine' => ['medicine_id', 999],
            'no packs' => ['packs', null],
            'zero packs' => ['packs', 0],
            'part of a pack' => ['packs', 1.5],
            'zero units' => ['units_per_pack', 0],
            'too precise units' => ['units_per_pack', 1.005],
            'no cost' => ['cost_per_pack', null],
            'negative cost' => ['cost_per_pack', -1],
            'too precise cost' => ['cost_per_pack', 1.005],
            'no expiry date' => ['expiry_date', null],
            'wrong expiry format' => ['expiry_date', '30-06-2027'],
            'long batch number' => ['batch_number', str_repeat('a', 101)],
        ];
    }

    #[DataProvider('invalidLines')]
    public function test_one_wrong_line_saves_nothing(string $field, mixed $value): void
    {
        $this->receive(['lines' => [$this->line(), $this->line([$field => $value])]])
            ->assertSessionHasErrors("lines.1.$field")
            ->assertSessionDoesntHaveErrors("lines.0.$field");

        $this->assertNothingSaved();
    }

    public function test_quantity_of_a_line_has_a_limit(): void
    {
        $this->receive(['lines' => [$this->line(['packs' => 10000, 'units_per_pack' => 100])]])
            ->assertSessionHasErrors(['lines.0.packs' => 'The quantity cannot be more than 999,999.']);

        $this->assertNothingSaved();
    }

    public function test_deleted_medicine_cannot_be_received(): void
    {
        $this->medicine->delete();

        $this->receive()->assertSessionHasErrors('lines.0.medicine_id');

        $this->assertNothingSaved();
    }

    public function test_failure_while_saving_a_later_line_saves_nothing(): void
    {
        $saved = 0;
        StockMovement::creating(function () use (&$saved) {
            if (++$saved === 2) {
                throw new RuntimeException('Second line failed.');
            }
        });

        $this->receive(['lines' => [$this->line(), $this->line()]])->assertServerError();

        $this->assertSame(2, $saved);
        $this->assertNothingSaved();
    }

    public function test_received_date_uses_the_clinic_day(): void
    {
        $this->travelTo('2026-12-24 18:00:00');

        $this->get(route('purchases.create'))->assertInertia(fn (Assert $page) => $page->where('today', '2026-12-25'));
        $this->receive(['received_date' => '2026-12-25'])->assertSessionHasNoErrors();
        $this->receive(['received_date' => '2026-12-26', 'invoice_number' => 'INV-2'])
            ->assertSessionHasErrors(['received_date' => 'The received date cannot be in the future.']);
    }

    public function test_invoice_number_is_unique_for_each_supplier(): void
    {
        $other = Supplier::create(['name' => 'Beta Medical']);

        $this->receive()->assertSessionHasNoErrors();
        $this->receive()->assertSessionHasErrors([
            'invoice_number' => 'This invoice number is already recorded for this supplier.',
        ]);
        $this->assertSame(1, Purchase::count());

        $this->receive(['supplier_id' => $other->id])->assertSessionHasNoErrors();
        $this->receive(['invoice_number' => ''])->assertSessionHasNoErrors();
        $this->receive(['invoice_number' => ''])->assertSessionHasNoErrors();
        $this->assertSame(4, Purchase::count());
    }

    public function test_receive_page_has_suppliers_and_medicines_with_prices(): void
    {
        $this->get(route('purchases.create'))->assertInertia(fn (Assert $page) => $page
            ->component('purchases/create')
            ->where('today', '2026-12-24')
            ->where('suppliers', [['id' => $this->supplier->id, 'name' => 'Alpha Pharma']])
            ->has('medicines', 1)
            ->where('medicines.0.label', $this->medicine->label)
            ->where('medicines.0.unit_price', 0.05));
    }

    public function test_purchase_opens_with_its_details(): void
    {
        $this->receive(['lines' => [$this->line(), $this->line(['expiry_date' => '2026-12-23'])]]);
        $purchase = Purchase::sole();

        $this->get(route('purchases.show', $purchase))->assertInertia(fn (Assert $page) => $page
            ->component('purchases/show')
            ->where('purchase.supplier', 'Alpha Pharma')
            ->where('purchase.received_date', '2026-12-20')
            ->where('purchase.invoice_number', 'INV-1')
            ->where('purchase.notes', 'Left at reception')
            ->where('purchase.total', '62.50')
            ->where('purchase.created_by', $this->pharmacist->name)
            ->has('purchase.lines', 2)
            ->where('purchase.lines.0.medicine.label', $this->medicine->label)
            ->where('purchase.lines.0.packs', 5)
            ->where('purchase.lines.0.quantity', 500)
            ->where('purchase.lines.0.unit_cost', 0.0625)
            ->where('purchase.lines.0.total', 31.25)
            ->where('purchase.lines.0.batch_number', 'B-1')
            ->where('purchase.lines.0.is_expired', false)
            ->where('purchase.lines.1.is_expired', true));
    }

    public static function searches(): array
    {
        return ['supplier' => ['Beta'], 'invoice number' => ['V-7']];
    }

    #[DataProvider('searches')]
    public function test_list_is_filtered_by_search(string $search): void
    {
        $other = Supplier::create(['name' => 'Beta Medical']);
        $this->receive();
        $this->receive(['supplier_id' => $other->id, 'invoice_number' => 'INV-7']);

        $this->get(route('purchases.index', ['search' => $search]))->assertInertia(fn (Assert $page) => $page
            ->component('purchases/index')
            ->where('search', $search)
            ->has('purchases.data', 1)
            ->where('purchases.data.0.supplier', 'Beta Medical')
            ->where('purchases.data.0.lines_count', 1)
            ->where('purchases.data.0.total', '31.25'));
    }

    public function test_list_shows_the_latest_received_date_first(): void
    {
        foreach (['2026-12-01', '2026-12-10', '2026-11-05'] as $date) {
            $this->receive(['received_date' => $date, 'invoice_number' => '']);
        }

        $this->get(route('purchases.index'))->assertInertia(fn (Assert $page) => $page
            ->where('purchases.data.0.received_date', '2026-12-10')
            ->where('purchases.data.1.received_date', '2026-12-01')
            ->where('purchases.data.2.received_date', '2026-11-05'));
    }

    public function test_purchase_shows_in_the_stock_history_of_the_medicine(): void
    {
        $this->receive();

        $this->get(route('medicines.show', ['medicine' => $this->medicine, 'tab' => 'history']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('movements.data', 1)
                ->where('movements.data.0.type', 'purchase')
                ->where('movements.data.0.source.id', Purchase::sole()->id));
    }

    public function test_saved_purchase_cannot_be_edited_or_deleted(): void
    {
        $this->receive();
        $url = route('purchases.show', Purchase::sole());

        $this->put($url)->assertMethodNotAllowed();
        $this->delete($url)->assertMethodNotAllowed();
        $this->assertFalse(Route::has('purchases.edit'));
    }

    public function test_supplier_with_purchases_cannot_be_deleted(): void
    {
        $this->receive();

        $this->delete(route('settings.suppliers.destroy', $this->supplier))
            ->assertRedirectToRoute('settings.suppliers.index')
            ->assertSessionHas('error', 'This supplier has purchases and cannot be deleted.');

        $this->assertModelExists($this->supplier);
    }

    public function test_purchase_pages_need_their_permissions(): void
    {
        $this->receive();
        $purchase = Purchase::sole();

        $viewer = User::factory()->create()->givePermissionTo('view_stock');
        $this->actingAs($viewer)->get(route('purchases.index'))->assertOk();
        $this->get(route('purchases.show', $purchase))->assertOk();
        $this->get(route('purchases.create'))->assertForbidden();
        $this->receive(['invoice_number' => 'INV-2'])->assertForbidden();

        $this->actingAs(User::factory()->create()->assignRole('Doctor'));
        $this->get(route('purchases.index'))->assertForbidden();
        $this->get(route('purchases.show', $purchase))->assertForbidden();
        $this->assertSame(1, Purchase::count());

        auth()->logout();
        $this->get(route('purchases.index'))->assertRedirectToRoute('login');
    }

    public function test_existing_pharmacist_gets_the_permission_and_other_roles_do_not_change(): void
    {
        $migration = require database_path('migrations/2026_12_24_000024_add_receive_purchase_permission.php');
        $before = $this->permissionsByRole();

        $migration->down();
        $this->assertFalse(Permission::where('name', 'receive_purchase')->exists());

        $migration->up();

        $after = $this->permissionsByRole();
        $this->assertSame($before, $after);
        $this->assertContains('receive_purchase', $after['Pharmacist']);
        $this->assertNotContains('receive_purchase', $after['Doctor']);
    }

    private function receive(array $changes = []): TestResponse
    {
        return $this->post(route('purchases.store'), [
            'supplier_id' => $this->supplier->id,
            'received_date' => '2026-12-20',
            'invoice_number' => 'INV-1',
            'notes' => 'Left at reception',
            'lines' => [$this->line()],
            ...$changes,
        ]);
    }

    private function line(array $changes = []): array
    {
        return [
            'medicine_id' => $this->medicine->id,
            'packs' => 5,
            'units_per_pack' => 100,
            'cost_per_pack' => 6.25,
            'expiry_date' => '2027-06-30',
            'batch_number' => 'B-1',
            ...$changes,
        ];
    }

    private function assertNothingSaved(): void
    {
        foreach (['purchases', 'purchase_lines', 'medicine_batches', 'stock_movements'] as $table) {
            $this->assertDatabaseCount($table, 0);
        }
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
