---
name: laravel-backend
description: Laravel rules for routes, controllers, Form Requests, authorization, Eloquent, migrations, transactions, queues, caching, logging and security in an Inertia app. Use when changing anything under app/, routes/, database/ or config/.
---
# Laravel backend

Generate with `php artisan make:* --no-interaction`.

## Request flow
Route (middleware, binding) → Form Request (`authorize`, `rules`) → controller → model or action → redirect + flash.

## Routes
- `Route::resource(...)->only([...])` inside `auth` groups; add `verified` when used by siblings.
- Extra state changes get their own verb: `PATCH projects/{project}/status`. Never change state on GET.
- Register only routes with a working controller method and page. No `edit` or `create` route when the form is a modal.
- Named routes and route model binding; no queries in route files.
- A nested record must belong to its parent, or the route returns 404: start the method with `abort_unless($consultation->patient_id === $patient->id, 404)`, or use `scopeBindings()` when the parent has the matching relationship. Check ids in the body too: `Rule::exists('visits', 'id')->where('patient_id', $this->route('patient')->id)`. Test: `tests/Feature/PatientRecordOwnershipTest.php`.
- Throttle login, password, export and mail endpoints.

## Controllers
- Seven resource methods; anything else is a new controller or `__invoke`.
- Return `Inertia\Response` for GET and `RedirectResponse` for writes. JSON only for real API or `useHttp` endpoints.
- Extract to a class in `app/Services` when a write has several steps or two callers (see `app/Services/Vaccination/`). No repositories or services that only wrap Eloquent, no static utility classes for business logic.

```php
public function update(UpdateProjectRequest $request, Project $project): RedirectResponse
{
    $project->update($request->validated());

    return to_route('projects.index')
        ->with('success', 'Project updated successfully');
}
```

## Validation and authorization
- Write with `$request->validated()` or `safe()`, never `all()`.
- Authorize in the Form Request: `return $this->user()->can('update', $this->route('project'));`. Without a request class: `Gate::authorize('delete', $project)`.
- The project has no policies: routes check permissions with `->can('…')`, so existing requests omit `authorize()` unless a record needs an extra rule (`UpdateRoleRequest`).
- `auth` middleware is not authorization. Every bound model needs an ownership or role check.
- Array rules, not pipe strings. `Rule::enum()`, `Rule::unique()->ignore($model)`; `sometimes` only for partial updates.
- A foreign id from the client must be checked as accessible to the user, not only `exists`.
- Set `user_id`, roles, prices and totals on the server, never from input. Enforce tenant boundaries.

## Models
- Follow sibling models for mass assignment (`#[Fillable([...])]` attribute or `$fillable`). Keep owner and privilege columns out.
- Type relations with generics: `/** @return BelongsTo<User, $this> */`.
- Use `casts()`: enums, `datetime`, `hashed`, `decimal:2`. Money is a decimal column, never float.
- Local scopes for reused query conditions.
- Use `HasFactory` only when the factory class exists in `database/factories/`.
- Strict mode (`Model::shouldBeStrict`) is not enabled: check for N+1 yourself.

## Queries
- Eager load what the page renders; `withCount`/`withExists` rather than loading a relation to count it.
- Paginate lists that can grow, with `->withQueryString()`. Add a unique tiebreaker to the order.
- Wrap `orWhere` in a closure so it cannot escape an ownership filter.
- Allowlist sort columns and directions; never pass input to `orderBy` or raw SQL.
- `chunkById`/`lazyById` for bulk work. Select only needed columns when rows are wide.

## Migrations
- `foreignId('user_id')->constrained()` with an explicit delete rule. Index columns you filter or sort by.
- Working `down()`. On populated tables: add nullable → backfill → enforce.
- Unique constraints in the DB as well as in validation.
- Relational data goes in tables, not JSON. Soft deletes only for a business reason.
- Preserve existing data; consider locks on large tables.

## Writes and side effects
- `DB::transaction()` for multi-write operations; `lockForUpdate()` for balances, stock and counters.
- Queue mail, exports and slow HTTP. Jobs idempotent, dispatched `->afterCommit()` when inside a transaction.
- HTTP client: always `timeout()`, and `throw()` or handle failure.
- Database constraints guard invariants; validation alone does not.
- No irreversible external calls inside a transaction: it may retry.
- Uploads: validate type and size, use `store()` generated names, keep private files off the public disk.

## Spatie Laravel Permission
- Permission names are snake_case `{action}_{resource}`: `view_patient`, `create_patient`, `update_patient`, `delete_patient`. Never dots, hyphens, spaces or camelCase.
- Check permissions (`can()`, `->can('…')` on the route), not role names. Roles only group permissions.
- For now each user has one role: `role_id` in the user requests, saved with `syncRoles($role)`. The tables still allow several, so do not add a database limit; several roles may come later.
- Use a Policy when ownership or context matters; it may call `$user->can('update_patient')`.
- New permission: add a case to `App\Enums\Permission` and its `groups()`, mirror it in `resources/js/types/permission.ts`, run `php artisan db:seed --class=RoleSeeder`, then give it to roles in Settings > Roles. The seeder never changes existing roles.
- Admin passes every check through `Gate::before`; the role cannot be edited or deleted, and `User::isLastActiveAdmin()` protects the last one.
- A page shared by several roles must filter its props in the controller. Hiding a tab or button in React is not enough.
- `RoutePermissionTest` fails for a signed-in route without a permission. Modal content renders outside the Inertia page: pass it permission results as props.

## Cache, errors, security
- Optimize measured bottlenecks only. Cached values need an expiry and an invalidation plan; put the user or tenant id in the key of scoped data. `Cache::lock()` for exclusive work.
- Queued jobs define tries, timeout and failure handling. Do not queue trivial work.
- Never swallow exceptions or show internals to users. Handle expected business errors separately, with a clear message and correct status.
- Log useful context, never passwords, tokens or personal data.
- Check for IDOR, mass assignment, privilege escalation, XSS and SQL injection. Read secrets through `config()`; never send them to the client.

If Laravel Boost tools are available, use them for version-aware docs; otherwise read the installed package code under `vendor/laravel/framework`.
