<?php

namespace Tests\Feature;

use App\Models\Unit;
use App\Models\User;
use App\Models\Vaccine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class VaccineTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Unit $unit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
        $this->unit = Unit::create(['name' => 'ml']);
        $this->actingAs($this->user);
    }

    private function ageRule(array $overrides = []): array
    {
        return [
            'min_age' => 0,
            'min_age_unit' => 'day',
            'max_age' => null,
            'max_age_unit' => 'day',
            'dose_rules' => [[
                'amount' => 0.5,
                'amount_unit_id' => $this->unit->id,
                'interval_from_previous_dose' => null,
                'interval_from_previous_dose_unit' => null,
            ]],
            ...$overrides,
        ];
    }

    public function test_list_is_filtered_by_search(): void
    {
        Vaccine::create(['name' => 'Alpha', 'price' => 12.5]);
        Vaccine::create(['name' => 'Beta']);

        $this->get(route('vaccines.index', ['search' => 'Alp']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('vaccines/index')
                ->where('search', 'Alp')
                ->where('vaccines.per_page', 20)
                ->has('vaccines.data', 1)
                ->where('vaccines.data.0.name', 'Alpha')
                ->where('vaccines.data.0.price', 12.5)
                ->where('units', [['id' => $this->unit->id, 'name' => 'ml']]));
    }

    public function test_vaccine_can_be_created(): void
    {
        $this->post(route('vaccines.store'), [
            'name' => 'BCG',
            'description' => '',
            'price' => 12.5,
            'age_rules' => [$this->ageRule()],
        ])
            ->assertRedirectToRoute('vaccines.index')
            ->assertSessionHas('success', 'Vaccine created successfully');

        $vaccine = Vaccine::sole();

        $this->assertSame($this->user->id, $vaccine->created_by);
        $this->assertSame(12.5, $vaccine->price);
        $this->assertSame(0.5, $vaccine->ageRules()->sole()->dose_rules[0]['amount']);
    }

    public function test_update_keeps_adds_and_removes_age_rules(): void
    {
        $vaccine = Vaccine::create(['name' => 'BCG']);
        $kept = $vaccine->ageRules()->create($this->ageRule(['max_age' => 5]));
        $removed = $vaccine->ageRules()->create($this->ageRule(['min_age' => 6]));

        $this->put(route('vaccines.update', $vaccine), [
            'name' => 'BCG 2',
            'description' => 'Updated',
            'price' => 0,
            'age_rules' => [
                $this->ageRule(['id' => $kept->id, 'min_age' => 1]),
                $this->ageRule(['min_age' => 9]),
            ],
        ])
            ->assertRedirectToRoute('vaccines.index')
            ->assertSessionHas('success', 'Vaccine updated successfully');

        $this->assertSame('BCG 2', $vaccine->refresh()->name);
        $this->assertModelMissing($removed);
        $this->assertSame(1, $kept->refresh()->min_age);
        $this->assertNull($kept->max_age);
        $this->assertSame([1, 9], $vaccine->ageRules()->orderBy('min_age')->pluck('min_age')->all());
    }

    public function test_vaccine_can_be_deleted(): void
    {
        $vaccine = Vaccine::create(['name' => 'BCG']);

        $this->delete(route('vaccines.destroy', $vaccine))
            ->assertRedirectToRoute('vaccines.index')
            ->assertSessionHas('success', 'Vaccine deleted successfully');

        $this->assertModelMissing($vaccine);
    }
}
