<?php

use App\Models\Project;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to login', function () {
    $this->get(route('projects.index'))->assertRedirect(route('login'));
});

test('users see and search only their own projects', function () {
    $user = User::factory()->create();
    Project::factory()->for($user)->create(['name' => 'Apollo']);
    Project::factory()->for($user)->create(['name' => 'Gemini']);
    Project::factory()->create(['name' => 'Apollo of someone else']);

    $this->actingAs($user)->get(route('projects.index', ['search' => 'apollo']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Projects/Index')
            ->has('projects.data', 1)
            ->where('projects.data.0.name', 'Apollo')
            ->missing('projects.data.0.user_id')
            ->where('search', 'apollo'));
});

test('users can create a project', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('projects.store'), ['name' => 'Apollo', 'status' => 'active'])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('projects.index'));

    $this->assertDatabaseHas('projects', ['user_id' => $user->id, 'name' => 'Apollo']);
});

test('invalid input is rejected', function (array $input, string $field) {
    $this->actingAs(User::factory()->create())
        ->post(route('projects.store'), ['name' => 'Apollo', 'status' => 'active', ...$input])
        ->assertSessionHasErrors($field);

    $this->assertDatabaseEmpty('projects');
})->with([
    'missing name' => [['name' => ''], 'name'],
    'unknown status' => [['status' => 'nope'], 'status'],
]);

test('owners can update and delete a project', function () {
    $project = Project::factory()->create();

    $this->actingAs($project->user)
        ->put(route('projects.update', $project), ['name' => 'Renamed', 'status' => 'archived'])
        ->assertRedirect(route('projects.index'));

    expect($project->refresh()->name)->toBe('Renamed');

    $this->delete(route('projects.destroy', $project))->assertRedirect(route('projects.index'));

    $this->assertModelMissing($project);
});

test('other users cannot update or delete a project', function () {
    $project = Project::factory()->create(['name' => 'Apollo']);

    $this->actingAs(User::factory()->create());

    $this->put(route('projects.update', $project), ['name' => 'Hacked', 'status' => 'active'])->assertForbidden();
    $this->delete(route('projects.destroy', $project))->assertForbidden();

    expect($project->refresh()->name)->toBe('Apollo');
});
