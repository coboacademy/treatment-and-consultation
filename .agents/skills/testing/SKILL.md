---
name: testing
description: PHPUnit feature tests for Laravel + Inertia - page props, validation, authorization, flash, deferred props and fakes. Use when writing, fixing or reviewing tests, or after changing a route, request, policy or controller.
---
# Testing (PHPUnit)

Feature tests through HTTP by default; unit tests only for pure logic and repository checks (`NoCommentsTest`, `AgentDocsTest`, `DefinitionOfDoneHookTest`). Pest is not installed: write PHPUnit classes in `tests/Feature/*Test.php`, with `RefreshDatabase` and `test_snake_case` methods. Run one file while working: `php artisan test tests/Feature/MedicineSettingsTest.php`.

**Reference:** `tests/Feature/MedicineSettingsTest.php` covers search, writes, validation and guests for several modules through one data provider.

## Cover for every endpoint
1. Guest is redirected to login.
2. Allowed user succeeds: response and database.
3. Where access rules exist: another user gets 403 and nothing changes.
4. Invalid input: `assertSessionHasErrors`, nothing saved.
5. Lists: scoping, search, pagination.
6. Edge cases, and rollback for multi-step or concurrent writes.

For a bug fix, write the failing test first.

## Patterns
```php
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;

public function test_list_is_filtered_by_search(): void
{
    $this->actingAs(User::factory()->admin()->create());
    Unit::create(['name' => 'Tablet']);
    Unit::create(['name' => 'Bottle']);

    $this->get(route('settings.units.index', ['search' => 'Tab']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('units/index')
            ->has('units.data', 1)
            ->where('units.data.0.name', 'Tablet'));
}

public static function invalidNames(): array
{
    return ['missing' => [null], 'too long' => [str_repeat('a', 256)]];
}

#[DataProvider('invalidNames')]
public function test_name_is_validated(?string $name): void
{
    $this->actingAs(User::factory()->admin()->create())
        ->post(route('settings.units.store'), ['name' => $name])
        ->assertSessionHasErrors('name');
}
```
- Deferred props: `->missing('stats')->loadDeferredProps(fn (Assert $page) => $page->has('stats'))`.
- Partial reload: `->reloadOnly('logs', fn (Assert $page) => $page->has('logs'))`.
- Flash after a write: `->assertSessionHas('success', 'Unit created successfully')`.

## Rules
- Use the factory when one exists (`User`, `Patient`, `Medicine`, `MedicineBatch`); otherwise `Model::create([...])` with the fewest fields, or add a factory when several tests need it. Create only what the assertion needs.
- `User::factory()->admin()` passes every permission check. A plain `User::factory()` user has no role, so use it to test 403. For one role's access: `User::factory()->create()->assignRole('Nurse')`; the starting roles exist in every test database.
- A new signed-in route needs a permission or an entry in `WITHOUT_PERMISSION` in `tests/Feature/RoutePermissionTest.php`.
- `Queue::fake()`, `Mail::fake()`, `Storage::fake()`; `Http::preventStrayRequests()` with `Http::fake()`.
- Do not run `npm run build` while feature tests run: it replaces the asset manifest and they fail with "Unexpected Inertia asset version".
- Freeze time with `$this->travelTo(...)` for date logic.
- Assert behavior, not internals. Do not mock Eloquent. Never weaken or delete a test to make it pass.
