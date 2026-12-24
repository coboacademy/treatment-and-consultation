<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Medicine;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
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
        $category = Category::create(['name' => 'Analgesic']);
        $unit = Unit::create(['name' => 'tablet']);
        Medicine::factory()->create([
            'name' => 'Alpha',
            'category_id' => $category->id,
            'unit_id' => $unit->id,
        ]);
        Medicine::factory()->create(['name' => 'Beta']);

        $this->get(route('medicines.index', ['search' => 'Alp']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('medicines/index')
                ->where('search', 'Alp')
                ->has('medicines.data', 1)
                ->where('medicines.data.0.name', 'Alpha')
                ->where('categories', [['id' => $category->id, 'name' => 'Analgesic']])
                ->where('units', [['id' => $unit->id, 'name' => 'tablet']]));
    }

    public function test_medicine_can_be_created(): void
    {
        $category = Category::create(['name' => 'Analgesic']);
        $unit = Unit::create(['name' => 'tablet']);

        $this->post(route('medicines.store'), [
            'name' => 'Paracetamol',
            'dosage_form' => 'tablet',
            'description' => 'Pain relief',
            'strength' => '500 mg',
            'category_id' => $category->id,
            'unit_id' => $unit->id,
            'unit_price' => 12.5,
        ])
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine created successfully');

        $medicine = Medicine::sole();

        $this->assertSame('Paracetamol', $medicine->name);
        $this->assertSame('tablet', $medicine->dosage_form);
        $this->assertSame('Pain relief', $medicine->description);
        $this->assertSame('500 mg', $medicine->strength);
        $this->assertSame($category->id, $medicine->category_id);
        $this->assertSame($unit->id, $medicine->unit_id);
        $this->assertEquals(12.5, $medicine->unit_price);
    }

    public function test_medicine_can_be_updated(): void
    {
        $medicine = Medicine::factory()->create(['name' => 'Paracetamol']);
        Medicine::factory()->create(['name' => 'Ibuprofen']);

        $this->put(route('medicines.update', $medicine), [
            'name' => 'Paracetamol updated',
            'dosage_form' => 'capsule',
            'description' => 'Updated',
            'unit_price' => 5,
        ])
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine updated successfully');

        $medicine->refresh();

        $this->assertSame('Paracetamol updated', $medicine->name);
        $this->assertSame('capsule', $medicine->dosage_form);
        $this->assertSame('Updated', $medicine->description);

        $this->put(route('medicines.update', $medicine), [
            'name' => 'Paracetamol updated',
            'dosage_form' => 'capsule',
            'unit_price' => 0,
        ])->assertSessionHasNoErrors();
        $this->assertEquals(0, $medicine->fresh()->unit_price);

        $this->put(route('medicines.update', $medicine), [
            'name' => 'Paracetamol updated',
            'dosage_form' => 'capsule',
        ])->assertSessionHasErrors('unit_price');

        $this->put(route('medicines.update', $medicine), [
            'name' => 'Ibuprofen',
            'dosage_form' => 'capsule',
        ])->assertSessionHasErrors('name');
    }

    public function test_medicine_can_be_deleted(): void
    {
        $medicine = Medicine::factory()->create();

        $this->delete(route('medicines.destroy', $medicine))
            ->assertRedirectToRoute('medicines.index')
            ->assertSessionHas('success', 'Medicine deleted successfully');

        $this->assertSoftDeleted($medicine);
    }

    public function test_medicine_validation(): void
    {
        $this->post(route('medicines.store'), [
            'name' => '',
            'dosage_form' => '',
            'category_id' => 999,
            'unit_id' => 999,
            'unit_price' => -1,
        ])->assertSessionHasErrors([
            'name',
            'dosage_form',
            'category_id',
            'unit_id',
            'unit_price',
        ]);

        $this->post(route('medicines.store'), ['name' => 'Paracetamol', 'dosage_form' => 'tablet'])
            ->assertSessionHasErrors('unit_price');

        $this->assertSame(0, Medicine::count());
    }

    public function test_guests_are_redirected_to_login(): void
    {
        auth()->logout();

        $this->get(route('medicines.index'))->assertRedirectToRoute('login');
    }
}
