<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class VaccineTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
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
                'interval' => null,
                'interval_unit' => null,
                'interval_from' => 'previous',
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
                ->where('vaccines.data.0.price', 12.5));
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

        $rule = $vaccine->ageRules()->sole();

        $this->assertSame(
            [['interval' => null, 'interval_unit' => null, 'interval_from' => 'previous']],
            $rule->dose_rules,
        );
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
                $this->ageRule(['id' => $kept->id, 'min_age' => 9]),
                $this->ageRule(['min_age' => 1, 'max_age' => 9]),
            ],
        ])
            ->assertRedirectToRoute('vaccines.index')
            ->assertSessionHas('success', 'Vaccine updated successfully');

        $this->assertSame('BCG 2', $vaccine->refresh()->name);
        $this->assertModelMissing($removed);
        $this->assertSame(9, $kept->refresh()->min_age);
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

    public function test_vaccine_used_in_a_patient_course_cannot_be_deleted(): void
    {
        $vaccine = Vaccine::create(['name' => 'BCG']);
        $vaccine->ageRules()->create($this->ageRule());
        $course = VaccineCourse::create([
            'patient_id' => Patient::factory()->create()->id,
            'vaccine_id' => $vaccine->id,
            'name' => 'BCG',
            'created_by' => $this->user->id,
        ]);

        $this->assertDeleteIsRefused($vaccine);

        $this->assertSame($vaccine->id, $course->refresh()->vaccine_id);
        $this->assertSame(1, $vaccine->ageRules()->count());
    }

    public function test_vaccine_with_a_stock_lot_cannot_be_deleted(): void
    {
        $vaccine = Vaccine::create(['name' => 'BCG']);
        DB::table('vaccine_lots')->insert([
            'vaccine_id' => $vaccine->id,
            'lot_number' => 'A1',
            'expiry_date' => '2030-01-01',
            'received_quantity' => 1,
        ]);

        $this->assertDeleteIsRefused($vaccine);

        $this->assertDatabaseCount('vaccine_lots', 1);
    }

    public function test_unused_vaccine_can_be_deleted_while_another_is_used(): void
    {
        $used = Vaccine::create(['name' => 'BCG']);
        $unused = Vaccine::create(['name' => 'Polio']);
        $rule = $unused->ageRules()->create($this->ageRule());
        VaccineCourse::create([
            'patient_id' => Patient::factory()->create()->id,
            'vaccine_id' => $used->id,
            'name' => 'BCG',
            'created_by' => $this->user->id,
        ]);

        $this->delete(route('vaccines.destroy', $unused))->assertSessionHas('success');

        $this->assertModelMissing($unused);
        $this->assertModelMissing($rule);
        $this->assertModelExists($used);
    }

    public function test_every_table_that_references_vaccines_blocks_deletion(): void
    {
        $tables = collect(Schema::getTables())
            ->pluck('name')
            ->filter(fn (string $table) => collect(Schema::getForeignKeys($table))
                ->contains('foreign_table', 'vaccines'))
            ->reject(fn (string $table) => $table === 'vaccine_age_rules')
            ->values()
            ->all();

        $this->assertEqualsCanonicalizing($tables, Vaccine::REFERENCING_TABLES);
    }

    private function assertDeleteIsRefused(Vaccine $vaccine): void
    {
        $this->delete(route('vaccines.destroy', $vaccine))
            ->assertRedirectToRoute('vaccines.index')
            ->assertSessionHas('error', 'This vaccine is already used in other records and cannot be deleted.')
            ->assertSessionMissing('success');

        $this->assertModelExists($vaccine);
    }
}
