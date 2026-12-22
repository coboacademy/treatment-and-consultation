---
name: laravel-backend
description: Laravel rules for routes, controllers, Form Requests, policies, Spatie permissions, Eloquent, migrations, transactions, queues, caching, logging and security in an Inertia app. Use when changing anything under app/, routes/, database/ or config/.
---
# Laravel backend

Generate with `php artisan make:* --no-interaction`.

## Request flow
Route (middleware, binding) → Form Request (`authorize`, `rules`) → controller → model or action → redirect + flash.

## Routes
- `Route::resource(...)->only([...])` inside `auth` groups; add `verified` when used by siblings.
- Extra state changes get their own verb: `PATCH projects/{project}/status`. Never change state on GET.
- Named routes and route model binding; no queries in route files.
- Scope nested bindings: `->scoped()` or `scopeBindings()`.
- Throttle login, password, export and mail endpoints.

## Controllers
- Seven resource methods; anything else is a new controller or `__invoke`.
- Return `Inertia\Response` for GET and `RedirectResponse` for writes. JSON only for real API or `useHttp` endpoints.
- Extract to `app/Actions` when a write has several steps or two callers. No repositories or services that only wrap Eloquent, no static utility classes for business logic.

```php
public function update(UpdateProjectRequest $request, Project $project): RedirectResponse
{
    $project->update($request->validated());

    Inertia::flash('toast', ['type' => 'success', 'message' => __('Project updated.')]);

    return to_route('projects.index');
}
```

## Validation and authorization
- Write with `$request->validated()` or `safe()`, never `all()`.
- Authorize in the Form Request: `return $this->user()->can('update', $this->route('project'));`. Without a request class: `Gate::authorize('delete', $project)`.
- `auth` middleware is not authorization. Every bound model needs an ownership or role check.
- Array rules, not pipe strings. `Rule::enum()`, `Rule::unique()->ignore($model)`; `sometimes` only for partial updates.
- A foreign id from the client must be checked as accessible to the user, not only `exists`.
- Set `user_id`, roles, prices and totals on the server, never from input. Enforce tenant boundaries.

## Models
- Follow sibling models for mass assignment (`#[Fillable([...])]` attribute or `$fillable`). Keep owner and privilege columns out.
- Type relations with generics: `/** @return BelongsTo<User, $this> */`.
- Use `casts()`: enums, `datetime`, `hashed`, `decimal:2`. Money is a decimal column, never float.
- Local scopes for reused query conditions.
- Use `Model::shouldBeStrict(! app()->isProduction())` to surface N+1 and missing attributes.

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

## Spatie Laravel Permission (when installed)
- Permission names are snake_case `{action}_{resource}`: `view_patient`, `create_patient`, `update_patient`, `delete_patient`. Never dots, hyphens, spaces or camelCase.
- Check permissions (`can()`, `permission:` middleware), not role names. Roles only group permissions.
- Use a Policy when ownership or context matters; it may call `$user->can('update_patient')`.
- Define permissions in one place and reuse them. Extend the existing structure.

## Cache, errors, security
- Optimize measured bottlenecks only. Cached values need an expiry and an invalidation plan; put the user or tenant id in the key of scoped data. `Cache::lock()` for exclusive work.
- Queued jobs define tries, timeout and failure handling. Do not queue trivial work.
- Never swallow exceptions or show internals to users. Handle expected business errors separately, with a clear message and correct status.
- Log useful context, never passwords, tokens or personal data.
- Check for IDOR, mass assignment, privilege escalation, XSS and SQL injection. Read secrets through `config()`; never send them to the client.

Use Laravel Boost's version-aware docs tools when available.
