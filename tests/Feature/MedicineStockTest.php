<?php

namespace Tests\Feature;

use App\Enums\StockMovementType;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\MedicineDispensing;
use App\Models\Patient;
use App\Models\Role;
use App\Models\StockMovement;
use App\Models\Unit;
use App\Models\User;
use App\Models\Visit;
use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class MedicineStockTest extends TestCase
{
    use RefreshDatabase;

    private const PAYLOAD = [
        'quantity' => 100.5,
        'expiry_date' => '2027-06-30',
        'batch_number' => 'A-1',
        'unit_cost' => 0.0625,
    ];

    private User $pharmacist;

    private Visit $visit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->pharmacist = User::factory()->create()->assignRole('Pharmacist');
        $this->visit = Visit::create([
            'patient_id' => Patient::factory()->create()->id, 'type' => 'opd', 'status' => 'active',
        ]);
        $this->actingAs($this->pharmacist);
    }

    public function test_opening_stock_creates_a_batch_and_its_record(): void
    {
        $medicine = Medicine::factory()->create();
        $url = route('medicines.show', $medicine);

        $this->from($url)->post(route('medicines.opening-stock.store', $medicine), self::PAYLOAD)
            ->assertRedirect($url)
            ->assertSessionHas('success', 'Opening stock added successfully');

        $batch = $medicine->batches()->sole();
        $this->assertSame('A-1', $batch->batch_number);
        $this->assertSame('2027-06-30', $batch->expiry_date->toDateString());
        $this->assertSame(0.0625, $batch->unit_cost);
        $this->assertSame(100.5, $batch->remaining_quantity);

        $movement = StockMovement::sole();
        $this->assertTrue($movement->batch->is($batch));
        $this->assertSame(StockMovementType::Opening, $movement->type);
        $this->assertSame(100.5, $movement->quantity);
        $this->assertSame($this->pharmacist->id, $movement->user_id);
        $this->assertNotNull($movement->created_at);
        $this->assertNull($movement->source);
    }

    public function test_opening_stock_needs_only_a_quantity_and_an_expiry_date(): void
    {
        $medicine = Medicine::factory()->create();

        $this->openStock($medicine, ['batch_number' => '', 'unit_cost' => ''])->assertSessionHasNoErrors();

        $batch = $medicine->batches()->sole();
        $this->assertNull($batch->batch_number);
        $this->assertNull($batch->unit_cost);
    }

    public static function invalidOpeningStock(): array
    {
        return [
            'no quantity' => ['quantity', null],
            'zero quantity' => ['quantity', 0],
            'negative quantity' => ['quantity', -1],
            'too precise quantity' => ['quantity', 1.005],
            'no expiry date' => ['expiry_date', null],
            'wrong date format' => ['expiry_date', '30-06-2027'],
            'negative cost' => ['unit_cost', -1],
            'long batch number' => ['batch_number', str_repeat('a', 101)],
        ];
    }

    #[DataProvider('invalidOpeningStock')]
    public function test_opening_stock_is_validated(string $field, mixed $value): void
    {
        $this->openStock(Medicine::factory()->create(), [$field => $value])->assertSessionHasErrors($field);

        $this->assertDatabaseCount('medicine_batches', 0);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_stock_pages_need_their_permissions(): void
    {
        $medicine = Medicine::factory()->withStock(5)->create();
        $show = route('medicines.show', $medicine);

        $viewer = User::factory()->create()->givePermissionTo('view_medicine', 'update_medicine', 'view_stock');
        $this->actingAs($viewer)->get($show)->assertOk();
        $this->openStock($medicine)->assertForbidden();

        $editor = User::factory()->create()->givePermissionTo('view_medicine', 'update_medicine');
        $this->actingAs($editor)->get($show)->assertForbidden();
        $this->get(route('medicines.index'))->assertInertia(fn (Assert $page) => $page
            ->has('medicines.data', 1)
            ->missing('medicines.data.0.stock_quantity')
            ->missing('medicines.data.0.expired_quantity')
            ->missing('medicines.data.0.batches'));

        auth()->logout();
        $this->get($show)->assertRedirectToRoute('login');
        $this->openStock($medicine)->assertRedirectToRoute('login');

        $this->assertDatabaseCount('medicine_batches', 1);
    }

    public function test_batches_are_listed_and_expired_stock_is_separate(): void
    {
        $medicine = Medicine::factory()->create(['unit_id' => Unit::create(['name' => 'tablet'])->id]);
        $empty = $this->batch($medicine, 0, '2027-01-01');
        $later = $this->batch($medicine, 0.2, '2028-01-01');
        $expired = $this->batch($medicine, 4, '2026-12-23');
        $unknown = $this->batch($medicine, 0.1, null);

        $this->get(route('medicines.show', $medicine))->assertInertia(fn (Assert $page) => $page
            ->component('medicines/show')
            ->where('medicine.label', $medicine->label)
            ->where('medicine.stock_quantity', 0.3)
            ->where('medicine.expired_quantity', 4)
            ->where('batches.data', fn ($batches) => $batches->pluck('id')->all() === [
                $unknown->id, $expired->id, $later->id, $empty->id,
            ])
            ->where('batches.data.0.expiry_date', null)
            ->where('batches.data.0.is_expired', false)
            ->where('batches.data.1.is_expired', true)
            ->where('batches.data.2.expiry_date', '2028-01-01'));

        $this->get(route('medicines.index'))->assertInertia(fn (Assert $page) => $page
            ->where('medicines.data.0.stock_quantity', 0.3)
            ->where('medicines.data.0.expired_quantity', 4));
    }

    public function test_dispensing_uses_the_batch_that_expires_first(): void
    {
        $medicine = Medicine::factory()->create();
        $later = $this->batch($medicine, 10, '2028-01-01');
        $sooner = $this->batch($medicine, 3, '2027-01-01');
        $unknown = $this->batch($medicine, 2, null);
        $expired = $this->batch($medicine, 50, '2026-12-23');

        $this->dispense([[$medicine, 6.5]])->assertSessionHasNoErrors();

        $this->assertRemaining([[$unknown, 0], [$sooner, 0], [$later, 8.5], [$expired, 50]]);
        $dispensing = MedicineDispensing::sole();
        $movements = StockMovement::orderBy('id')->get();
        $this->assertSame([-2.0, -3.0, -1.5], $movements->pluck('quantity')->all());
        $this->assertSame([$this->pharmacist->id], $movements->pluck('user_id')->unique()->all());
        $this->assertTrue($movements->every(fn (StockMovement $movement) => $movement->source->is($dispensing)
            && $movement->type === StockMovementType::Dispensing));
    }

    public function test_batch_is_usable_through_its_expiry_date_in_clinic_time(): void
    {
        $medicine = Medicine::factory()->create();
        $batch = $this->batch($medicine, 2, '2026-12-24');

        $this->travelTo('2026-12-24 16:59:59');
        $this->dispense([[$medicine, 1]])->assertSessionHasNoErrors();

        $this->travelTo('2026-12-24 17:00:00');
        $this->dispense([[$medicine, 1]])->assertSessionHasErrors('items.0.quantity');

        $this->assertRemaining([[$batch, 1]]);
    }

    public function test_dispensing_more_than_the_available_stock_changes_nothing(): void
    {
        $available = Medicine::factory()->withStock(10)->create();
        $short = Medicine::factory()->withStock(3)->create();
        $this->batch($short, 100, '2026-12-01');

        $this->dispense([[$available, 1], [$short, 2], [$short, 2]])
            ->assertSessionHasErrors(['items.2.quantity' => "Not enough {$short->label} in stock."]);

        $this->assertDatabaseCount('medicine_dispensings', 0);
        $this->assertDatabaseCount('charges', 0);
        $this->assertDatabaseCount('stock_movements', 0);
        $this->assertSame(113.0, (float) MedicineBatch::sum('remaining_quantity'));
    }

    public function test_decimal_quantities_use_the_exact_stock(): void
    {
        $medicine = Medicine::factory()->create();
        $first = $this->batch($medicine, 0.1, '2027-01-01');
        $second = $this->batch($medicine, 0.2, '2027-02-01');

        $this->dispense([[$medicine, 0.3]])->assertSessionHasNoErrors();

        $this->assertRemaining([[$first, 0], [$second, 0]]);
    }

    public function test_batch_changed_after_it_was_read_cannot_go_below_zero(): void
    {
        $medicine = Medicine::factory()->create();
        $batch = $this->batch($medicine, 5, '2027-01-01');
        $dispensing = $this->oldDispensing($medicine, 5);
        $isTaken = false;

        MedicineBatch::retrieved(function (MedicineBatch $read) use (&$isTaken) {
            if (! $isTaken) {
                $isTaken = true;
                DB::table('medicine_batches')->where('id', $read->id)->update(['remaining_quantity' => 1]);
            }
        });

        try {
            app(StockService::class)->dispense($dispensing, $this->pharmacist);
            $this->fail('The batch went below 0.');
        } catch (RuntimeException) {
            $this->assertRemaining([[$batch, 1]]);
            $this->assertDatabaseCount('stock_movements', 0);
        }
    }

    public function test_deleting_a_dispensing_returns_stock_to_its_batches(): void
    {
        $medicine = Medicine::factory()->create();
        $sooner = $this->batch($medicine, 2, '2026-12-24');
        $later = $this->batch($medicine, 5, '2027-01-01');
        $this->dispense([[$medicine, 3]])->assertSessionHasNoErrors();
        $dispensing = MedicineDispensing::sole();
        $this->travelTo('2027-06-01 05:00:00');

        $this->deleteDispensing($dispensing)->assertSessionHas('success');

        $this->assertModelMissing($dispensing);
        $this->assertRemaining([[$sooner, 2], [$later, 5]]);
        $this->assertSame([-2.0, -1.0, 2.0, 1.0], StockMovement::orderBy('id')->pluck('quantity')->all());
        $this->assertSame(2, StockMovement::where('type', StockMovementType::DispensingReturn)->count());

        $this->deleteDispensing($dispensing)->assertNotFound();
        $this->assertRemaining([[$sooner, 2], [$later, 5]]);
    }

    public function test_deleting_a_dispensing_from_before_batches_changes_no_stock(): void
    {
        $medicine = Medicine::factory()->create();
        $batch = $this->batch($medicine, 5, '2027-01-01');

        $this->deleteDispensing($this->oldDispensing($medicine, 3))->assertSessionHas('success');

        $this->assertDatabaseCount('medicine_dispensings', 0);
        $this->assertDatabaseCount('stock_movements', 0);
        $this->assertRemaining([[$batch, 5]]);
    }

    public function test_existing_stock_moves_into_a_batch_and_back(): void
    {
        $migration = require database_path('migrations/2026_12_24_000017_create_medicine_batches_and_stock_movements.php');
        $stocked = Medicine::factory()->create();
        $empty = Medicine::factory()->create();
        $this->batch($stocked, 2, '2027-01-01');
        $this->batch($stocked, 5.5, '2026-01-01');

        $migration->down();

        $this->assertEquals(7.5, DB::table('medicines')->where('id', $stocked->id)->value('stock_quantity'));
        $this->assertEquals(0, DB::table('medicines')->where('id', $empty->id)->value('stock_quantity'));
        $this->assertFalse(Schema::hasTable('medicine_batches'));

        $migration->up();

        $batch = MedicineBatch::sole();
        $this->assertSame([$stocked->id, 7.5, null], [$batch->medicine_id, $batch->remaining_quantity, $batch->expiry_date]);
        $movement = StockMovement::sole();
        $this->assertSame([StockMovementType::Opening, 7.5], [$movement->type, $movement->quantity]);
        $this->assertFalse(Schema::hasColumn('medicines', 'stock_quantity'));
    }

    public function test_existing_pharmacist_gets_stock_permissions_and_other_roles_do_not_change(): void
    {
        $migration = require database_path('migrations/2026_12_24_000018_add_stock_permissions.php');
        $before = Role::with('permissions')->get()->mapWithKeys(fn (Role $role) => [
            $role->name => $role->permissions->pluck('name')->sort()->values()->all(),
        ]);

        $migration->down();
        $this->assertFalse(Permission::whereIn('name', ['view_stock', 'adjust_stock'])->exists());

        $migration->up();

        $after = Role::with('permissions')->get()->mapWithKeys(fn (Role $role) => [
            $role->name => $role->permissions->pluck('name')->sort()->values()->all(),
        ]);
        $this->assertSame($before->all(), $after->all());
        $this->assertContains('adjust_stock', $after['Pharmacist']);
        $this->assertNotContains('view_stock', $after['Doctor']);
    }

    /** @param  array<string, mixed>  $values */
    private function openStock(Medicine $medicine, array $values = []): TestResponse
    {
        return $this->post(route('medicines.opening-stock.store', $medicine), [...self::PAYLOAD, ...$values]);
    }

    private function batch(Medicine $medicine, float $quantity, ?string $expiryDate): MedicineBatch
    {
        return MedicineBatch::factory()->for($medicine)->create([
            'remaining_quantity' => $quantity, 'expiry_date' => $expiryDate,
        ]);
    }

    /** @param  list<array{Medicine, float}>  $items */
    private function dispense(array $items): TestResponse
    {
        return $this->post(route('patients.dispensings.store', $this->visit->patient_id), [
            'visit_id' => $this->visit->id,
            'items' => array_map(fn (array $item) => ['medicine_id' => $item[0]->id, 'quantity' => $item[1]], $items),
        ]);
    }

    private function oldDispensing(Medicine $medicine, float $quantity): MedicineDispensing
    {
        return $this->visit->medicineDispensings()->create([
            'patient_id' => $this->visit->patient_id, 'medicine_id' => $medicine->id,
            'quantity' => $quantity, 'dispensed_at' => now(),
        ]);
    }

    private function deleteDispensing(MedicineDispensing $dispensing): TestResponse
    {
        return $this->delete(route('patients.dispensings.destroy', [$this->visit->patient_id, $dispensing]));
    }

    /** @param  list<array{MedicineBatch, float|int}>  $expected */
    private function assertRemaining(array $expected): void
    {
        foreach ($expected as [$batch, $quantity]) {
            $this->assertSame((float) $quantity, $batch->fresh()->remaining_quantity);
        }
    }
}
