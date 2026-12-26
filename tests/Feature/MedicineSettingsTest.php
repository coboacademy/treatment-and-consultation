<?php

namespace Tests\Feature;

use App\Models\DosageForm;
use App\Models\MedicationRoute;
use App\Models\MedicineInstruction;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MedicineSettingsTest extends TestCase
{
    use RefreshDatabase;

    public static function modules(): array
    {
        return [
            'units' => [Unit::class, 'settings.units', 'units/index', 'units', 'Unit'],
            'routes' => [MedicationRoute::class, 'routes', 'routes/index', 'medicationRoutes', 'Route'],
            'medicine instructions' => [MedicineInstruction::class, 'medicine-instructions', 'medicine-instructions/index', 'medicineInstructions', 'Medicine instruction'],
            'dosage forms' => [DosageForm::class, 'dosage-forms', 'dosage-forms/index', 'dosageForms', 'Dosage form'],
        ];
    }

    #[DataProvider('modules', validateArgumentCount: false)]
    public function test_list_is_filtered_by_search(string $model, string $routeName, string $page, string $prop): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $model::query()->delete();
        $model::create(['name' => 'Alpha']);
        $model::create(['name' => 'Beta']);

        $this->get(route("{$routeName}.index", ['search' => 'Alp']))
            ->assertInertia(fn (Assert $assert) => $assert
                ->component($page)
                ->where('search', 'Alp')
                ->has("{$prop}.data", 1)
                ->where("{$prop}.data.0.name", 'Alpha'));
    }

    #[DataProvider('modules')]
    public function test_changes_redirect_to_the_list_with_success_messages(string $model, string $routeName, string $page, string $prop, string $label): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $model::query()->delete();

        $this->post(route("{$routeName}.store"), ['name' => 'Alpha', 'description' => ''])
            ->assertRedirectToRoute("{$routeName}.index")
            ->assertSessionHas('success', "{$label} created successfully");

        $record = $model::sole();

        $this->put(route("{$routeName}.update", $record), ['name' => 'Alpha', 'description' => 'Updated'])
            ->assertRedirectToRoute("{$routeName}.index")
            ->assertSessionHas('success', "{$label} updated successfully");

        $this->assertSame('Updated', $record->refresh()->description);

        $this->delete(route("{$routeName}.destroy", $record))
            ->assertRedirectToRoute("{$routeName}.index")
            ->assertSessionHas('success', "{$label} deleted successfully");

        $this->assertModelMissing($record);
    }

    #[DataProvider('modules', validateArgumentCount: false)]
    public function test_name_is_required(string $model, string $routeName): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $model::query()->delete();

        $this->post(route("{$routeName}.store"), ['name' => ''])
            ->assertSessionHasErrors('name');

        $this->assertSame(0, $model::count());
    }

    #[DataProvider('modules', validateArgumentCount: false)]
    public function test_guests_are_redirected_to_login(string $model, string $routeName): void
    {
        $this->get(route("{$routeName}.index"))->assertRedirectToRoute('login');
    }
}
