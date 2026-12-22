---
name: crud-module
description: Step-by-step recipe with working templates for a full CRUD module (migration, model, policy, requests, controller, routes, React list page, form dialog, tests). Use when adding a new resource or list/create/edit/delete screen.
---
# CRUD module

If the project already has a CRUD module, copy that one, including its modal, form and search helpers. Use these templates only to fill gaps.

Example resource: `Project` owned by a user. Read each template when you reach its step, not all at once.

| # | Create | Template in `assets/` |
|---|---|---|
| 1 | migration, `app/Enums/ProjectStatus.php` | `migration.php`, `ProjectStatus.php` |
| 2 | `app/Models/Project.php`, factory | `Project.php`, `ProjectFactory.php` |
| 3 | `app/Policies/ProjectPolicy.php` | `ProjectPolicy.php` |
| 4 | `app/Http/Requests/Projects/*` | `StoreProjectRequest.php`, `UpdateProjectRequest.php` |
| 5 | `app/Http/Controllers/ProjectController.php` | `ProjectController.php` |
| 6 | route and `User::projects()` | below |
| 7 | `tests/Feature/ProjectTest.php`, run it | `ProjectTest.php` |
| 8 | `resources/js/types/project.ts` | `project.ts` |
| 9 | `resources/js/pages/Projects/Index.tsx` | `Index.tsx` |
| 10 | shared form fields, if the project has none | see the `forms` skill |
| 11 | `resources/js/pages/Projects/Partials/ProjectFormDialog.tsx` | `ProjectFormDialog.tsx` |
| 12 | navigation link | follow the sidebar's pattern |

```php
// routes/web.php, inside the auth group
Route::resource('projects', ProjectController::class)->only(['index', 'store', 'update', 'destroy']);

// app/Models/User.php
/** @return HasMany<Project, $this> */
public function projects(): HasMany
{
    return $this->hasMany(Project::class);
}
```

## Adapt
- Match the project's page folder and file casing, and change `Inertia::render('Projects/Index')` and the test with it.
- Spatie Permission installed? Policies check `view_project`, `create_project`, `update_project`, `delete_project` as well as ownership.
- Not owned by a user? Replace the ownership checks in the policy, requests and index query with role checks. Do not just remove them.
- Shared `Paginated<T>` type exists? Import it instead of the one in `project.ts`.
- Large form (about 8+ fields, or uploads)? Use `Create.tsx` / `Edit.tsx` pages rather than a dialog.
- Records that matter for audit? Soft deletes or an archive status rather than hard delete.
