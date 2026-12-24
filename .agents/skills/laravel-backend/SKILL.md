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
- Permission on each route: `->can('update_unit')`; on `Route::resource`, one `->middlewareFor('update', 'can:update_medicine')` per action, as `medicines` does in `routes/web.php`.
- A nested record must belong to its parent, or the route returns 404: start the method with `abort_unless($consultation->patient_id === $patient->id, 404)`, or use `scopeBindings()` when the parent has the matching relationship. Check ids in the body too: `Rule::exists('visits', 'id')->where('patient_id', $this->route('patient')->id)`. Test: `tests/Feature/PatientRecordOwnershipTest.php`.
- Autocomplete: `/autocomplete/{model}` serves only the models in `AutocompleteController::PERMISSIONS`. To add one, list its permissions there and use the `Autocompletable` trait on the model.
- Throttle login, password, export and mail endpoints.

## Controllers
- Seven resource methods; anything else is a new controller or `__invoke`.
- Return `Inertia\Response` for GET and `RedirectResponse` for writes. JSON only for real API or `useHttp` endpoints.
- Extract to a class in `app/Services` when a write has several steps or two callers (see `app/Services/BillingService.php`). No repositories or services that only wrap Eloquent, no static utility classes for business logic.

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
- The project has no policies: routes check permissions, so existing requests omit `authorize()` unless a record needs an extra rule (`UpdateRoleRequest`).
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
- `DB::transaction()` for multi-write operations; `lockForUpdate()` for balances and counters. SQLite ignores `lockForUpdate()`, so do not rely on it alone: write the row first inside the transaction (`BillingService::lockInvoice()`), or use a conditional `update()` and check the affected rows (`BillingService::waiveCharge()`).
- Queue mail, exports and slow HTTP. Jobs idempotent, dispatched `->afterCommit()` when inside a transaction.
- HTTP client: always `timeout()`, and `throw()` or handle failure.
- Database constraints guard invariants; validation alone does not.
- No irreversible external calls inside a transaction: it may retry.
- Uploads: validate type and size, use `store()` generated names, keep private files off the public disk.

## Billing and dates
- `app/Services/BillingService.php` owns every money rule. Controllers call it inside the same transaction as the clinical save; do not write charges, invoices or payments elsewhere.
- A billable model uses the `Billable` trait and has an alias in the morph map in `AppServiceProvider`. Block price changes and deletes with `ensureNotInvoiced()`, and send `invoice_lock` to the page. Vaccine doses are the exception: `chargeDose()` and `moveDoseCharge()` handle them without the trait.
- Invoices and payments are voided with a reason, never edited or deleted. Status and balance are calculated, not stored.
- The app timezone is UTC. For a calendar date such as "today", use `now(config('app.clinic_timezone'))`.
- A clock time such as an 08:00 dose is clinic time: build it in the clinic timezone, then call `->setTimezone(config('app.timezone'))` before saving, as `MedicationOrder::generateNextDose()` does.

## Visits and medication orders
- A patient has at most one active visit, enforced by the partial unique index `visits_one_active_per_patient`. Start a visit only with `Patient::startVisit()`, inside a transaction, and handle the index error as `VisitController::store` does.
- A visit starts as `OPD`; `admit` makes it `IPD`. Only an active visit can be admitted or closed.
- An order has one pending dose at a time. Recording it as provided, missed or refused creates the next one with `MedicationOrder::generateNextDose()`; when none is left, the order is completed. `PRN` orders do neither.
- Write a `MedicationAudit::log()` entry for every change to an order or dose.

## Appointments
- `app/Services/AppointmentService.php` owns booking and every status change. Statuses are in `App\Enums\AppointmentStatus`, with labels in `APPOINTMENT_STATUS` in `resources/js/config/status-badges.ts`. "Not updated" is calculated (Scheduled with a past date), never stored.
- A doctor or patient cannot have two Scheduled appointments at the same date and time. The service saves first and then checks, inside one transaction.
- `arrive()` works only on the appointment day. It links the active visit or starts one with `Patient::startVisit()`; a vaccination (`AppointmentType::startsVisit()`) gets no visit.
- `User::doctors()` lists active users who can create consultations, Admins included. Do not look for a role name.
- `Appointment::summary()` shapes a row for the list and the patient page. It sends vaccine names only to users with `view_vaccination`.

## Vaccine courses
- New vaccination work uses `VaccineCourse` and `VaccineCourseDose`. `PatientVaccination`, `PatientVaccinePackage` and `VaccinationVisitOutcome` hold old records: do not write to them. `Patient::nextDoseForVaccine()` still reads old vaccinations for alerts.
- Standard dose dates come from the vaccine's age rules through `VaccinationStatusService::standardDates()`. The server calculates them again on save and rejects dates that no longer match.
- Doses are handled in order: only `VaccineCourse::nextDose()` can be recorded or waived. Lock the course row first and reject a stale dose id, as `VaccineCourseController::update` does. Administered dates must stay in dose order.
- Editing a recorded or waived dose needs `correct_vaccination` and saves `corrected_by` and `corrected_at`.
- Recording a dose creates its charge with `BillingService::chargeDose()`: free at price 0, no amount yet when the vaccine has no price. `BillingService::fillMissingPrices()` fills those in when the price is set.
- Course and dose status is calculated in `VaccineCourse::summary()`, never stored. Due alerts come from `Patient::vaccineAlerts()`.
- `Vaccine::deleteIfUnused()` checks every table in `REFERENCING_TABLES`; add a new table with a `vaccine_id` there.

## Medicine stock
- `app/Services/StockService.php` owns every stock change. Call it inside the same transaction as the related save; never write `remaining_quantity` or `stock_movements` elsewhere.
- `StockService::dispense()` takes from the usable batch that expires first and returns `false` when stock is too low, so the caller must roll back. `StockService::returnDispensed()` puts the quantity back in the same batches.
- Show a medicine with its `label` attribute (name, strength, dosage form); a query with limited columns must select all three.
- Stock movements are never edited or deleted. Fix a mistake with a new movement.
- A stock adjustment saves its `StockAdjustmentReason` in `reason` and free text in `note`. Reasons are mirrored in `resources/js/interfaces/medicine-batch.ts`; only `StockAdjustmentReason::forAdding()` can add stock.
- A medicine with a batch has stock history: it cannot be deleted, change unit or lose its unit. A new `StockMovementType` needs a label in `resources/js/pages/medicines/partials/stock-history.tsx`.
- `StockService::receivePurchase()` saves a purchase with one batch per line. `PurchaseLine` calculates quantity, unit cost and line total; the expiry date, batch number and medicine live on its batch. Purchases are never edited or deleted: `StockService::voidPurchase()` voids one with a reason, only while none of its stock is used, and removes what is left in its batches. The unique supplier invoice number is a partial index (`where voided_at is null`), so recreate it after a migration that rebuilds `purchases`.
- Stock warnings are calculated, not stored: `Medicine::withStockWarnings()` with the `stock_warnings` attribute for labels, `whereStockWarning()` for the filter. Change a rule in both. Cases live in `App\Enums\StockWarning`, with labels in `STOCK_WARNING` in `resources/js/config/status-badges.ts`.
- Read totals with `Medicine::withStock()`: `stock_quantity` leaves out expired batches, `expired_quantity` holds them. Send batches and costs only to users with `view_stock`.

## Spatie Laravel Permission
- Permission names are snake_case `{action}_{resource}`: `view_patient`, `create_patient`, `update_patient`, `delete_patient`. Never dots, hyphens, spaces or camelCase.
- Check permissions (`can()` in code, `can:` on the route), not role names. Roles only group permissions.
- For now each user has one role: `role_id` in the user requests, saved with `syncRoles($role)`. The tables still allow several, so do not add a database limit; several roles may come later.
- Use a Policy when ownership or context matters; it may call `$user->can('update_patient')`.
- New permission: add a case to `App\Enums\Permission` and its `groups()` (admin-only ones stay out of `groups()`), mirror it in `resources/js/types/permission.ts`, and add a migration that creates it for existing databases, like `database/migrations/2026_12_24_000009_add_void_billing_permission.php`. Then give it to roles in Settings > Roles; `RoleSeeder` never changes existing roles.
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
