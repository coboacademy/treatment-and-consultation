<?php

namespace Tests\Feature;

use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\Unit;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MedicineTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
        $this->actingAs($this->user);
    }

    public function test_list_is_filtered_by_search(): void
    {
        $unit = Unit::create(['name' => 'tablet']);
        Medicine::factory()->create([
            'name' => 'Alpha',
            'strength' => '5 mg',
            'dosage_form' => 'tablet',
            'unit_id' => $unit->id,
        ]);
        Medicine::factory()->create(['name' => 'Beta']);

        $this->get(route('medicines.index', ['search' => 'Alp']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('medicines/index')
                ->where('search', 'Alp')
                ->has('medicines.data', 1)
                ->where('medicines.data.0.name', 'Alpha')
                ->where('medicines.data.0.label', 'Alpha 5 mg (Tablet)')
                ->where('units', [['id' => $unit->id, 'name' => 'tablet']]));
    }

    public function test_medicine_can_be_created(): void
    {
        $unit = Unit::create(['name' => 'tablet']);

        $this->post(route('medicines.store'), [
            'name' => 'Paracetamol',
            'dosage_form' => 'tablet',
            'strength' => '500 mg',
            'unit_id' => $unit->id,
            'unit_price' => 12.5,
            'low_stock_at' => 20.5,
        ])
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine created successfully');

        $medicine = Medicine::sole();

        $this->assertSame('Paracetamol', $medicine->name);
        $this->assertSame('tablet', $medicine->dosage_form);
        $this->assertSame('500 mg', $medicine->strength);
        $this->assertSame($unit->id, $medicine->unit_id);
        $this->assertEquals(12.5, $medicine->unit_price);
        $this->assertSame(20.5, $medicine->low_stock_at);
    }

    public function test_medicine_can_be_updated(): void
    {
        $medicine = Medicine::factory()->create();
        $payload = $this->payload(['name' => 'Paracetamol updated', 'dosage_form' => 'capsule', 'unit_price' => 0]);

        $this->put(route('medicines.update', $medicine), $payload)
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine updated successfully');

        $medicine->refresh();

        $this->assertSame('Paracetamol updated', $medicine->name);
        $this->assertSame('capsule', $medicine->dosage_form);
        $this->assertEquals(0, $medicine->unit_price);

        $this->put(route('medicines.update', $medicine), $payload)->assertSessionHasNoErrors();
    }

    public function test_low_stock_number_is_optional_and_can_be_removed(): void
    {
        $medicine = Medicine::factory()->create(['low_stock_at' => 5]);
        $url = route('medicines.update', $medicine);

        foreach ([-1, 1.005, 1000000, 'many'] as $value) {
            $this->put($url, $this->payload(['low_stock_at' => $value]))->assertSessionHasErrors('low_stock_at');
        }

        $this->put($url, $this->payload())->assertSessionHasNoErrors();
        $this->assertSame(5.0, $medicine->fresh()->low_stock_at);

        $this->put($url, $this->payload(['low_stock_at' => 0]))->assertSessionHasNoErrors();
        $this->assertSame(0.0, $medicine->fresh()->low_stock_at);

        $this->put($url, $this->payload(['low_stock_at' => '']))->assertSessionHasNoErrors();
        $this->assertNull($medicine->fresh()->low_stock_at);
    }

    public function test_name_strength_and_dosage_form_are_unique_together(): void
    {
        $payload = $this->payload(['name' => 'Paracetamol', 'strength' => '500 mg']);
        $this->post(route('medicines.store'), $payload)->assertSessionHasNoErrors();
        $this->post(route('medicines.store'), $payload)->assertSessionHasErrors('name');

        $this->post(route('medicines.store'), [...$payload, 'strength' => '250 mg'])->assertSessionHasNoErrors();
        $this->post(route('medicines.store'), [...$payload, 'dosage_form' => 'syrup'])->assertSessionHasNoErrors();

        $this->post(route('medicines.store'), [...$payload, 'strength' => ''])->assertSessionHasNoErrors();
        $this->post(route('medicines.store'), [...$payload, 'strength' => ''])->assertSessionHasErrors('name');

        $other = Medicine::where('strength', '250 mg')->sole();
        $this->put(route('medicines.update', $other), $payload)->assertSessionHasErrors('name');

        $this->assertSame(4, Medicine::count());
    }

    public function test_medicine_can_be_deleted(): void
    {
        $medicine = Medicine::factory()->create();

        $this->delete(route('medicines.destroy', $medicine))
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine deleted successfully');

        $this->assertSoftDeleted($medicine);
    }

    public static function references(): array
    {
        return ['order' => ['order'], 'prescription' => ['prescription'], 'dispensing' => ['dispensing']];
    }

    #[DataProvider('references')]
    public function test_used_medicine_cannot_be_deleted(string $reference): void
    {
        $medicine = Medicine::factory()->create();
        $visit = $this->visit();

        match ($reference) {
            'order' => $visit->medicationOrders()->create([
                'medicine_id' => $medicine->id, 'dosage' => 1, 'unit' => 'tablet', 'interval' => 'QD',
            ]),
            'prescription' => $visit->prescriptions()->create()->items()->create([
                'medicine_id' => $medicine->id,
                'route_id' => MedicationRoute::create(['name' => 'Oral'])->id,
            ]),
            'dispensing' => $visit->medicineDispensings()->create([
                'patient_id' => $visit->patient_id, 'medicine_id' => $medicine->id,
                'quantity' => 1, 'dispensed_at' => now(),
            ]),
        };

        $this->delete(route('medicines.destroy', $medicine))
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('error', 'This medicine is already used in patient records and cannot be deleted.')
            ->assertSessionMissing('success');

        $this->assertNotSoftDeleted($medicine);
    }

    public function test_medicine_validation(): void
    {
        $this->post(route('medicines.store'), [
            'name' => '',
            'dosage_form' => '',
            'unit_id' => 999,
            'unit_price' => -1,
        ])->assertSessionHasErrors([
            'name',
            'dosage_form',
            'unit_id',
            'unit_price',
        ]);

        $this->post(route('medicines.store'), ['name' => 'Paracetamol', 'dosage_form' => 'tablet'])
            ->assertSessionHasErrors(['unit_id', 'unit_price']);

        $this->assertSame(0, Medicine::count());
    }

    public function test_guests_are_redirected_to_login(): void
    {
        auth()->logout();

        $this->get(route('medicines.index'))->assertRedirectToRoute('login');
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    private function payload(array $values = []): array
    {
        return [
            'name' => 'Paracetamol',
            'dosage_form' => 'tablet',
            'unit_id' => Unit::firstOrCreate(['name' => 'tablet'])->id,
            'unit_price' => 1,
            ...$values,
        ];
    }

    private function visit(): Visit
    {
        return Visit::create(['patient_id' => Patient::factory()->create()->id, 'type' => 'opd', 'status' => 'active']);
    }
}
