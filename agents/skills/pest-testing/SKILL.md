---
name: pest-testing
description: Pest feature tests for Laravel + Inertia - page props, validation, authorization, flash, deferred props and fakes. Use when writing, fixing or reviewing tests, or after changing a route, request, policy or controller.
---
# Pest testing

Feature tests through HTTP by default; unit tests only for pure logic. If the project uses PHPUnit classes, follow that. Run one file while working: `php artisan test tests/Feature/ProjectTest.php`.

## Cover for every endpoint
1. Guest is redirected to login.
2. Allowed user succeeds: response and database.
3. Another user gets 403 and nothing changes.
4. Invalid input: `assertSessionHasErrors`, nothing saved.
5. Lists: scoping, search, pagination.
6. Edge cases, and rollback for multi-step or concurrent writes.

For a bug fix, write the failing test first.

## Patterns
```php
use Inertia\Testing\AssertableInertia as Assert;

test('users see only their own projects', function () {
    $user = User::factory()->create();
    Project::factory()->for($user)->create(['name' => 'Mine']);
    Project::factory()->create();

    $this->actingAs($user)->get(route('projects.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Projects/Index')
            ->has('projects.data', 1)
            ->where('projects.data.0.name', 'Mine')
            ->missing('projects.data.0.user_id'));
});

test('name is validated', function (mixed $name) {
    $this->actingAs(User::factory()->create())
        ->post(route('projects.store'), ['name' => $name])
        ->assertSessionHasErrors('name');
})->with(['missing' => null, 'too long' => str_repeat('a', 256)]);
```
- Deferred props: `->missing('stats')->loadDeferredProps(fn (Assert $page) => $page->has('stats'))`.
- Partial reload: `->reloadOnly('logs', fn (Assert $page) => $page->has('logs'))`.
- Flash on a rendered page: `->hasFlash('toast.type', 'success')`.

## Rules
- Factories with states, not hand-built rows. Create only what the assertion needs.
- `Queue::fake()`, `Mail::fake()`, `Storage::fake()`; `Http::preventStrayRequests()` with `Http::fake()`.
- Freeze time with `$this->travelTo(...)` for date logic.
- Assert behavior, not internals. Do not mock Eloquent. Never weaken or delete a test to make it pass.
