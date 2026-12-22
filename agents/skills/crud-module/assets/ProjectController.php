<?php

namespace App\Http\Controllers;

use App\Http\Requests\Projects\StoreProjectRequest;
use App\Http\Requests\Projects\UpdateProjectRequest;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString() ?: null;

        return Inertia::render('Projects/Index', [
            'projects' => Project::query()
                ->whereBelongsTo($request->user())
                ->when($search, fn (Builder $query) => $query->whereLike('name', "%{$search}%"))
                ->latest()
                ->latest('id')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Project $project) => $project->only('id', 'name', 'status', 'created_at')),
            'search' => $search,
        ]);
    }

    public function store(StoreProjectRequest $request): RedirectResponse
    {
        $request->user()->projects()->create($request->validated());

        return $this->done(__('Project created.'));
    }

    public function update(UpdateProjectRequest $request, Project $project): RedirectResponse
    {
        $project->update($request->validated());

        return $this->done(__('Project updated.'));
    }

    public function destroy(Project $project): RedirectResponse
    {
        Gate::authorize('delete', $project);

        $project->delete();

        return $this->done(__('Project deleted.'));
    }

    private function done(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('projects.index');
    }
}
