<?php

namespace Tests\Feature;

use App\Enums\StockAdjustmentReason;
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
            ->missing('medicines.data.0.stock_warnings')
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

    public static function stockWarnings(): array
    {
        return [
            'no low number' => [null, [], []],
            'above the low number' => [5, [[5.01, null]], []],
            'at the low number' => [0.3, [[0.1, null], [0.2, '2028-01-01']], ['low']],
            'nothing left' => [0, [], ['low']],
            'only expired stock' => [5, [[100, '2026-12-23']], ['low', 'expired']],
            'expires today' => [null, [[1, '2026-12-24']], ['expiring']],
            'expires in 90 days' => [null, [[1, '2027-03-24']], ['expiring']],
            'expires in 91 days' => [null, [[1, '2027-03-25']], []],
            'empty batches' => [null, [[0, '2026-12-23'], [0, '2027-01-01']], []],
            'unknown expiry' => [null, [[1, null]], []],
            'every warning' => [10, [[1, '2026-12-23'], [1, '2027-01-01']], ['low', 'expiring', 'expired']],
        ];
    }

    /**
     * @param  list<array{float|int, ?string}>  $batches
     * @param  list<string>  $expected
     */
    #[DataProvider('stockWarnings')]
    public function test_stock_warnings_match_their_filters(?float $lowStockAt, array $batches, array $expected): void
    {
        $medicine = Medicine::factory()->create(['low_stock_at' => $lowStockAt]);

        foreach ($batches as [$quantity, $expiryDate]) {
            $this->batch($medicine, $quantity, $expiryDate);
        }

        $this->get(route('medicines.index'))->assertInertia(fn (Assert $page) => $page
            ->where('medicines.data.0.stock_warnings', $expected));

        foreach (['low', 'expiring', 'expired'] as $warning) {
            $this->get(route('medicines.index', ['warning' => $warning]))->assertInertia(fn (Assert $page) => $page
                ->where('warning', $warning)
                ->has('medicines.data', in_array($warning, $expected, true) ? 1 : 0));
        }
    }

    public function test_stock_warnings_follow_the_clinic_day(): void
    {
        $medicine = Medicine::factory()->create();
        $this->batch($medicine, 1, '2026-12-24');
        $this->batch(Medicine::factory()->create(), 1, '2027-03-25');
        $expiring = route('medicines.index', ['warning' => 'expiring']);
        $expired = route('medicines.index', ['warning' => 'expired']);

        $this->travelTo('2026-12-24 16:59:59');
        $this->get($expiring)->assertInertia(fn (Assert $page) => $page
            ->where('medicines.data', fn ($medicines) => $medicines->pluck('id')->all() === [$medicine->id]));
        $this->get($expired)->assertInertia(fn (Assert $page) => $page->has('medicines.data', 0));

        $this->travelTo('2026-12-24 17:00:00');
        $this->get($expiring)->assertInertia(fn (Assert $page) => $page
            ->has('medicines.data', 1)
            ->where('medicines.data', fn ($medicines) => $medicines->pluck('id')->all() !== [$medicine->id]));
        $this->get($expired)->assertInertia(fn (Assert $page) => $page
            ->where('medicines.data', fn ($medicines) => $medicines->pluck('id')->all() === [$medicine->id]));
    }

    public function test_warning_filter_works_with_search_and_pagination(): void
    {
        $low = Medicine::factory()->count(21)->sequence(fn ($sequence) => ['name' => "Alpha {$sequence->index}"])
            ->create(['low_stock_at' => 1]);
        Medicine::factory()->create(['name' => 'Beta', 'low_stock_at' => 1]);
        Medicine::factory()->withStock()->create(['name' => 'Alpha stocked', 'low_stock_at' => 1]);
        $filters = ['search' => 'Alpha', 'warning' => 'low'];

        $this->get(route('medicines.index', [...$filters, 'page' => 2]))->assertInertia(fn (Assert $page) => $page
            ->where('medicines.total', 21)
            ->has('medicines.data', 1)
            ->where('medicines.data.0.id', $low->first()->id)
            ->where('medicines.prev_page_url', route('medicines.index', [...$filters, 'page' => 1])));

        $this->get(route('medicines.index', ['warning' => 'unknown']))->assertInertia(fn (Assert $page) => $page
            ->where('warning', null)
            ->where('medicines.total', 23));
    }

    public function test_warning_filter_does_nothing_without_stock_access(): void
    {
        Medicine::factory()->withStock()->create(['low_stock_at' => 1]);
        $viewer = User::factory()->create()->givePermissionTo('view_medicine');

        $this->actingAs($viewer)->get(route('medicines.index', ['warning' => 'low']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('warning', null)
                ->has('medicines.data', 1)
                ->missing('medicines.data.0.stock_warnings')
                ->missing('medicines.data.0.has_expiring_stock'));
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

    public function test_history_lists_every_stock_change_newest_first(): void
    {
        $medicine = Medicine::factory()->create();
        $other = Medicine::factory()->create();
        $this->openStock($other)->assertSessionHasNoErrors();
        $this->openStock($medicine, ['quantity' => 2, 'batch_number' => 'A', 'expiry_date' => '2027-01-01']);
        $this->openStock($medicine, ['quantity' => 5, 'batch_number' => 'B', 'expiry_date' => '2028-01-01']);
        $this->dispense([[$medicine, 3]])->assertSessionHasNoErrors();
        $dispensing = MedicineDispensing::sole();
        $patient = $this->visit->patient;
        $history = route('medicines.show', [$medicine, 'tab' => 'history']);

        $this->get($history)->assertInertia(fn (Assert $page) => $page
            ->component('medicines/show')
            ->missing('batches')
            ->has('movements.data', 4)
            ->where('movements.data.0.type', 'dispensing')
            ->where('movements.data.0.quantity', -1)
            ->where('movements.data.0.batch_number', 'B')
            ->where('movements.data.0.expiry_date', '2028-01-01')
            ->where('movements.data.0.user', $this->pharmacist->name)
            ->where('movements.data.0.reason', null)
            ->where('movements.data.0.created_at', '2026-12-24T05:00:00.000000Z')
            ->where('movements.data.0.source', ['id' => $dispensing->id, 'patient' => [
                'id' => $patient->id,
                'name' => "{$patient->khmer_first_name} {$patient->khmer_last_name}",
                'visit_id' => $this->visit->id,
            ]])
            ->where('movements.data.1.quantity', -2)
            ->where('movements.data.1.batch_number', 'A')
            ->where('movements.data.2.type', 'opening')
            ->where('movements.data.2.quantity', 5)
            ->where('movements.data.2.source', null));

        $this->deleteDispensing($dispensing)->assertSessionHas('success');

        $this->get($history)->assertInertia(fn (Assert $page) => $page
            ->has('movements.data', 6)
            ->where('movements.data.0.type', 'dispensing_return')
            ->where('movements.data.0.source', ['id' => $dispensing->id, 'patient' => null]));
    }

    public function test_history_is_paginated_without_extra_queries(): void
    {
        $medicine = Medicine::factory()->create();
        $this->openStock($medicine)->assertSessionHasNoErrors();
        $this->dispense(array_fill(0, 24, [$medicine, 1]))->assertSessionHasNoErrors();

        $this->get(route('medicines.show', [$medicine, 'tab' => 'history', 'page' => 2]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('movements.total', 25)
                ->has('movements.data', 5)
                ->where('movements.data.4.type', 'opening'));

        DB::enableQueryLog();
        $this->get(route('medicines.show', [$medicine, 'tab' => 'history']))->assertOk();
        $this->assertLessThan(20, count(DB::getQueryLog()));
    }

    public function test_history_needs_stock_access_and_hides_patients_without_theirs(): void
    {
        $medicine = Medicine::factory()->withStock(5)->create();
        $this->dispense([[$medicine, 1]])->assertSessionHasNoErrors();
        $history = route('medicines.show', [$medicine, 'tab' => 'history']);

        $viewer = User::factory()->create()->givePermissionTo('view_stock');
        $this->actingAs($viewer)->get($history)->assertInertia(fn (Assert $page) => $page
            ->where('movements.data.0.source.id', MedicineDispensing::sole()->id)
            ->where('movements.data.0.source.patient', null));

        $editor = User::factory()->create()->givePermissionTo('view_medicine', 'update_medicine');
        $this->actingAs($editor)->get($history)->assertForbidden();
    }

    public function test_medicine_with_stock_history_cannot_be_deleted(): void
    {
        $medicine = Medicine::factory()->create();
        $this->openStock($medicine, ['quantity' => 1])->assertSessionHasNoErrors();
        $this->dispense([[$medicine, 1]])->assertSessionHasNoErrors();
        $this->deleteDispensing(MedicineDispensing::sole());

        $this->delete(route('medicines.destroy', $medicine))
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('error', 'This medicine has stock history and cannot be deleted.');

        $this->assertNotSoftDeleted($medicine);
    }

    public function test_unit_is_locked_once_a_medicine_has_stock_history(): void
    {
        $tablet = Unit::create(['name' => 'tablet']);
        $box = Unit::create(['name' => 'box']);
        $medicine = Medicine::factory()->create(['unit_id' => $tablet->id]);
        $details = ['name' => 'Renamed', 'strength' => '1 g', 'dosage_form' => 'capsule', 'unit_price' => 9];
        $url = route('medicines.update', $medicine);

        $this->put($url, [...$details, 'unit_id' => $box->id])->assertSessionHasNoErrors();
        $this->openStock($medicine)->assertSessionHasNoErrors();

        $this->put($url, [...$details, 'name' => 'Other', 'unit_id' => $tablet->id])->assertSessionHasErrors([
            'unit_id' => 'The unit cannot be changed because this medicine has stock history.',
        ]);
        $this->assertSame(['Renamed', $box->id], [$medicine->fresh()->name, $medicine->fresh()->unit_id]);

        $this->put($url, [...$details, 'name' => 'Other', 'unit_price' => 10, 'unit_id' => $box->id])
            ->assertSessionHasNoErrors();
        $this->assertSame('Other', $medicine->fresh()->name);
        $this->get(route('medicines.index'))->assertInertia(fn (Assert $page) => $page
            ->where('medicines.data.0.has_stock_history', true));
    }

    public function test_missing_unit_can_be_set_on_a_medicine_with_stock_history(): void
    {
        $unit = Unit::create(['name' => 'tablet']);
        $medicine = Medicine::factory()->withStock()->create(['unit_id' => null]);

        $this->put(route('medicines.update', $medicine), [
            'name' => 'A', 'dosage_form' => 'tablet', 'unit_price' => 1, 'unit_id' => $unit->id,
        ])->assertSessionHasNoErrors();

        $this->assertSame($unit->id, $medicine->fresh()->unit_id);
    }

    public function test_unit_of_a_medicine_with_stock_history_cannot_be_deleted(): void
    {
        $used = Unit::create(['name' => 'tablet']);
        $unused = Unit::create(['name' => 'box']);
        Medicine::factory()->withStock()->create(['unit_id' => $used->id]);
        Medicine::factory()->create(['unit_id' => $unused->id]);
        $this->actingAs(User::factory()->admin()->create());

        $this->delete(route('settings.units.destroy', $used))
            ->assertSessionHas('error', 'This unit is used by a medicine with stock history and cannot be deleted.');
        $this->delete(route('settings.units.destroy', $unused))->assertSessionHas('success');

        $this->assertModelExists($used);
        $this->assertModelMissing($unused);
    }

    public function test_adjustment_changes_one_batch_and_is_recorded(): void
    {
        $medicine = Medicine::factory()->create();
        $batch = $this->batch($medicine, 10.3, '2027-01-01');
        $other = $this->batch($medicine, 5, '2027-01-01');
        $url = route('medicines.show', $medicine);

        $this->from($url)->adjust($batch, ['quantity' => 0.2, 'reason' => 'damaged', 'note' => 'Wet box'])
            ->assertRedirect($url)
            ->assertSessionHas('success', 'Stock adjusted successfully');
        $this->adjust($batch, ['direction' => 'add', 'quantity' => 2, 'reason' => 'count_correction'])
            ->assertSessionHasNoErrors();

        $this->assertRemaining([[$batch, 12.1], [$other, 5]]);
        $this->get(route('medicines.show', [$medicine, 'tab' => 'history']))->assertInertia(fn (Assert $page) => $page
            ->has('movements.data', 2)
            ->where('movements.data.0.type', 'adjustment')
            ->where('movements.data.0.quantity', 2)
            ->where('movements.data.0.reason', 'count_correction')
            ->where('movements.data.0.note', null)
            ->where('movements.data.1.quantity', -0.2)
            ->where('movements.data.1.reason', 'damaged')
            ->where('movements.data.1.note', 'Wet box')
            ->where('movements.data.1.user', $this->pharmacist->name)
            ->where('movements.data.1.source', null));
    }

    public function test_only_some_reasons_can_add_stock(): void
    {
        $batch = $this->batch(Medicine::factory()->create(), 10, '2027-01-01');

        foreach (StockAdjustmentReason::cases() as $reason) {
            $values = ['quantity' => 1, 'reason' => $reason->value, 'note' => 'Note'];
            $this->adjust($batch, $values)->assertSessionHasNoErrors();
            $response = $this->adjust($batch, [...$values, 'direction' => 'add']);

            in_array($reason->value, ['count_correction', 'other'], true)
                ? $response->assertSessionHasNoErrors()
                : $response->assertSessionHasErrors('reason');
        }

        $this->assertRemaining([[$batch, 5]]);
        $this->assertDatabaseCount('stock_movements', 9);
    }

    public static function invalidAdjustment(): array
    {
        return [
            'no direction' => ['direction', ['direction' => null]],
            'unknown direction' => ['direction', ['direction' => 'set']],
            'no quantity' => ['quantity', ['quantity' => null]],
            'zero quantity' => ['quantity', ['quantity' => 0]],
            'negative quantity' => ['quantity', ['quantity' => -1]],
            'too precise quantity' => ['quantity', ['quantity' => 1.005]],
            'no reason' => ['reason', ['reason' => null]],
            'unknown reason' => ['reason', ['reason' => 'gift']],
            'other without a note' => ['note', ['reason' => 'other', 'note' => ' ']],
            'long note' => ['note', ['note' => str_repeat('a', 256)]],
        ];
    }

    /** @param  array<string, mixed>  $values */
    #[DataProvider('invalidAdjustment')]
    public function test_adjustment_is_validated(string $field, array $values): void
    {
        $batch = $this->batch(Medicine::factory()->create(), 5, '2027-01-01');

        $this->adjust($batch, $values)->assertSessionHasErrors($field);

        $this->assertRemaining([[$batch, 5]]);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_adjustment_cannot_take_a_batch_below_zero(): void
    {
        $medicine = Medicine::factory()->create(['unit_id' => Unit::create(['name' => 'tablet'])->id]);
        $batch = $this->batch($medicine, 5, '2027-01-01');
        $this->batch($medicine, 100, '2027-01-01');

        $this->adjust($batch, ['quantity' => 5.01])->assertSessionHasErrors([
            'quantity' => 'You cannot remove more than is left in this batch (5 tablet).',
        ]);

        $this->assertRemaining([[$batch, 5]]);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_expired_batch_can_be_removed_by_adjustment(): void
    {
        $batch = $this->batch(Medicine::factory()->create(), 5, '2026-12-01');

        $this->adjust($batch, ['quantity' => 5, 'reason' => 'expired'])->assertSessionHasNoErrors();

        $this->assertRemaining([[$batch, 0]]);
    }

    public function test_adjustment_needs_its_permission_and_a_batch_of_the_medicine(): void
    {
        $batch = $this->batch(Medicine::factory()->create(), 5, '2027-01-01');
        $url = route('medicines.batches.adjustments.store', [Medicine::factory()->create(), $batch]);
        $this->post($url, ['direction' => 'remove', 'quantity' => 1, 'reason' => 'lost'])->assertNotFound();

        $viewer = User::factory()->create()->givePermissionTo('view_medicine', 'update_medicine', 'view_stock');
        $this->actingAs($viewer)->adjust($batch)->assertForbidden();

        auth()->logout();
        $this->adjust($batch)->assertRedirectToRoute('login');

        $this->assertRemaining([[$batch, 5]]);
    }

    /** @param  array<string, mixed>  $values */
    private function adjust(MedicineBatch $batch, array $values = []): TestResponse
    {
        return $this->post(route('medicines.batches.adjustments.store', [$batch->medicine_id, $batch]), [
            'direction' => 'remove', 'quantity' => 1, 'reason' => 'lost', ...$values,
        ]);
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
