# Developer Guide

New here? Start with this guide, then read `AGENTS.md`, the matching files in `.agents/skills/`, `GLOSSARY.md` and the decisions in `docs/adr/`. This project is a single Laravel monolith with Inertia pages, not a separate API plus SPA.

## 1. First-time setup

Requirements: PHP 8.5 (8.4 is also supported) with XML, ZIP, mbstring and SQLite extensions, Composer, Node.js with npm, and the `sqlite3` CLI.

Fast path:

```bash
composer setup
```

`composer setup` runs `composer install`, configures the git hooks, creates `.env` from `.env.example` when missing, generates the app key, runs migrations, installs npm packages with `--ignore-scripts`, and builds frontend assets.

Manual equivalent:

```bash
composer install
git config core.hooksPath .githooks
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm install
npm run build
```

If `database/database.sqlite` is missing, create it with `touch database/database.sqlite` before migrating.

Development data:

```bash
php artisan db:seed
```

There is no registration page. The full development seed runs `RoleSeeder` and loads medicine instructions, medication routes, units and diagnostic tests before creating a default admin if there is no active admin. Use the full seed only on development databases. To create just the account after migrating, run:

```bash
php artisan db:seed --class=DefaultAdminSeeder
```

The seeder prompts privately for the password for `admin@example.com`. Once an active admin exists, subsequent runs skip account creation.

`DatabaseSeeder` does not call `MedicineSeeder` or `VaccineSeeder`. Run those explicitly only when you need sample medicine or vaccine data:

```bash
php artisan db:seed --class=MedicineSeeder
php artisan db:seed --class=VaccineSeeder
```

`php artisan db:seed` also imports the gazetteer for patient addresses from `storage/app/gazetteer`. The headerless `.xlsx` workbooks contain the type, code, Khmer name and Latin name.

No registration route is enabled even though `app/Http/Controllers/Auth/RegisteredUserController.php` exists from the Breeze scaffold. Admins create users from Settings > Users.

## 2. Stack and architecture

Exact versions live in `composer.lock` and `package-lock.json`.

- Backend: Laravel 13, PHP 8.5, SQLite.
- Frontend: Inertia 3, React 19, TypeScript strict, Vite, MUI 9, MUI X DataGrid 9 and Date Pickers 9, React Hook Form 7, dayjs.
- Authorization: Spatie Laravel Permission 8, with permission names also typed in TypeScript.
- URLs: Ziggy `route()` in PHP and frontend. Wayfinder is not installed.
- Spreadsheet import: `openspout/openspout`.
- Tests: PHPUnit. Pest is not installed. No PHPStan or Larastan is configured.
- Runtime defaults: app timezone is UTC; the clinic calendar day uses `config('app.clinic_timezone')` (`Asia/Phnom_Penh`). File storage defaults to the private `local` disk at `storage/app/private`.

Request flow for a normal page:

1. Route in `routes/web.php` with `auth` and a `can:` permission check.
2. Form Request validates and authorizes writes.
3. Controller builds Inertia props or calls a model/service.
4. GET returns `Inertia::render('module/index', [...])`; the page path maps directly to the matching `index.tsx` under `resources/js/pages/`.
5. Writes redirect with a flash message such as `->with('success', 'Unit created successfully')`.
6. `ToastProvider` shows the flash. Pages must not show their own success toast.

Main frontend bootstrapping lives in `resources/js/app.tsx`. It wraps every page in `ToastProvider`, `ThemeProvider`, `CssBaseline`, `LocalizationProvider` and `ModalProvider`. It assigns `GuestLayout` to pages under `auth/` and `AppLayout` to everything else. Do not wrap page JSX in a layout inside the page.

Shared Inertia props come from `app/Http/Middleware/HandleInertiaRequests.php`:

- `auth.user`: id, name, email, email_verified_at only.
- `auth.permissions`: permission names for the signed-in user.
- `flash.success` and `flash.error`.

If shared props change, update `resources/js/types/index.ts` and the declarations in `resources/js/types/`. A denied page visit renders `resources/js/pages/errors/forbidden.tsx` through `bootstrap/app.php`; pages do not handle 403 themselves.

## 3. Project map

| Folder | Purpose |
|---|---|
| `app/Enums/` | PHP enums for permissions, statuses, stock reasons, warnings and appointment types. |
| `app/Http/Controllers/` | Thin controllers. `Auth/` is the Breeze auth flow; most other controllers map to one module. |
| `app/Http/Requests/` | Form Requests. Writes use `validated()`/`safe()`, never `$request->all()`. Shared validation concerns live in `Concerns/`. |
| `app/Http/Middleware/` | `HandleInertiaRequests` shares props; `EnsureUserIsActive` logs out deactivated users. |
| `app/Models/` | Eloquent models, relations, casts, scopes, calculated attributes and small domain methods. |
| `app/Services/` | Domain rules that span several writes: `BillingService`, `StockService`, `AppointmentService`, `PatientMedicalHistory`, `Vaccination/VaccinationStatusService`. |
| `app/Traits/` | `Billable` links a billable record to its charge; `Autocompletable` exposes search columns and labels. |
| `app/Helpers/` | Small helpers such as `GazetteerHelper`. Prefer model methods/services for domain logic. |
| `app/Imports/` | Spreadsheet import logic. |
| `config/` | Laravel config. The clinic timezone lives in `config/app.php`. |
| `database/migrations/` | Schema history. Never edit a deployed migration. |
| `database/seeders/` | Development and starting data, including roles and permissions. |
| `database/factories/` | Factories for tests (`User`, `Patient`, `Medicine`, `MedicineBatch`). Add `HasFactory` only when a factory exists. |
| `routes/web.php` | All signed-in app routes and the root redirect. |
| `routes/auth.php` | Login, password reset, password confirmation, email verification and logout. |
| `routes/console.php` | Console commands. |
| `resources/js/pages/` | Inertia pages and page-only `partials/`. The folder and `Inertia::render()` path must match. |
| `resources/js/components/forms/` | Shared React Hook Form fields. Always use these instead of recreating fields. |
| `resources/js/components/common/` | Shared app components such as `SearchBar`, `ReasonForm`, `NoPrint`. |
| `resources/js/components/ui/` | Generic modal, alert, toast and table building blocks. Its `input`, `select`, `textarea`, `checkbox` and `autocomplete` files are unused leftovers; use `components/forms/`. |
| `resources/js/components/patients/` and `components/appointments/` | Shared patient/appointment components used by more than one page or tab. |
| `resources/js/hooks/` | Shared hooks: debounced search, pagination, date field, permissions. |
| `resources/js/interfaces/` | `I<Model>` and `I<Model>FormData` types, re-exported from `resources/js/interfaces/index.ts`. |
| `resources/js/types/` | Shared Inertia props, form field types, global declarations and the mirrored `Permission` union. |
| `resources/js/config/` | App name, navigation, status badges, appointment type options. |
| `resources/js/utils/` | Formatting, helpers, constants and server-error mapping. |
| `resources/js/layouts/` | `AppLayout`, `GuestLayout` and `Sidebar`. |
| `resources/js/theme.ts` | Colors, typography, spacing, radii and MUI component defaults. |
| `resources/css/app.css` | Global CSS, keyframes and print rules. |
| `resources/views/app.blade.php` | Root Blade template for Inertia. |
| `tests/Feature/` | HTTP feature tests, one file usually named after the module or rule. |
| `tests/Unit/` | Guardrail tests including `NoCommentsTest` and `AgentDocsTest`. |
| `docs/` | Human documentation: setup reference, developer guide and architecture decision records in `docs/adr/`. |
| `.agents/skills/` | Detailed conventions for agents and humans; plain Markdown files. |
| `.githooks/` | Commit message hook and any repository hooks. |

## 4. Domain modules

The patient page is the hub. `resources/js/pages/patients/show.tsx` has sections: Medical History, Visit History, Vaccination, Appointments and Billing. Visit History has tabs for Consultation, Prescription, Dispensing, Para Clinic, Attachment, Medication Orders, Medication Administration and Surveillance. Medication Orders, Medication Administration and Surveillance require an IPD visit.

| Area | Backend highlights | Frontend highlights |
|---|---|---|
| Auth, profile, users | `app/Http/Controllers/Auth/`, `ProfileController`, `UserController`, `UserStatusController`, `RoleController` | `resources/js/pages/auth/`, `resources/js/pages/profile/`, `resources/js/pages/users/`, `resources/js/pages/roles/` |
| Dashboard | `DashboardController`, `BillingService`, permission-filtered sections | `resources/js/pages/dashboard/` and `partials/` |
| Patients | `PatientController`, `StorePatientRequest`, `UpdatePatientRequest`, `Patient`, `PatientMedicalHistory` | `resources/js/pages/patients/`, `resources/js/components/patients/patient-form.tsx` |
| Appointments | `AppointmentController`, `AppointmentService`, `Appointment`, appointment enums | `resources/js/pages/appointments/`, `resources/js/components/appointments/` |
| Visits and clinical records | `VisitController`, `ConsultationController`, `PatientSurveillanceController`, `ParaClinicRequestController`, `MedicalHistoryController` | Patient Visit History tabs and `resources/js/pages/visits/` |
| Prescriptions and dispensing | `PrescriptionController`, `MedicineDispensingController` | Visit History Prescription and Dispensing tabs |
| Medication orders | `MedicationOrderController`, `MedicationAdministrationController` | Visit History Medication Orders and Medication Administration tabs |
| Vaccination | `VaccineController`, `VaccineCourseController`, `VaccineCourseDoseController`, `VaccinationStatusService` | `resources/js/pages/vaccines/` and Patient Vaccination tab |
| Medicines and stock | `MedicineController`, `MedicineOpeningStockController`, `StockAdjustmentController`, `StockService` | `resources/js/pages/medicines/` |
| Purchases and suppliers | `PurchaseController`, `PurchaseVoidController`, `SupplierController`, `StockService` | `resources/js/pages/purchases/`, `resources/js/pages/suppliers/` |
| Billing | `InvoiceController`, `PaymentController`, `ChargeWaiverController`, `InvoiceVoidController`, `PaymentVoidController`, `BillingService` | Patient Billing tab under `resources/js/pages/patients/partials/tabs/billing/` |
| Settings | `UnitController`, `MedicationRouteController`, `MedicineInstructionController`, `DiagnosticTestController` | `resources/js/pages/units/`, `resources/js/pages/routes/`, `resources/js/pages/medicine-instructions/`, `resources/js/pages/diagnostic-tests/` |
| Gazetteer and autocomplete | `GazetteerController`, `AutocompleteController`, `database/seeders/GazetteerSeeder.php`, `app/Imports/GazetteerImport.php` | `resources/js/components/forms/server-autocomplete.tsx` and address fields |
| Help and component demo | `HelpController`, inline route for `components/index` | `resources/js/pages/help/`, `resources/js/pages/components/` |

## 5. Everyday commands

| Task | Command |
|---|---|
| Run app, queue listener and Vite together | `composer dev` |
| Run only backend server | `php artisan serve` (`composer dev` adds 20M upload limits) |
| Run only Vite | `npm run dev` |
| Run only queue listener | `php artisan queue:listen` |
| Run full test suite | `composer test` or `php artisan test` |
| Run one feature test | `php artisan test tests/Feature/MedicineSettingsTest.php` |
| Run one test name | `php artisan test --filter=test_name` |
| Run unit guardrails | `php artisan test tests/Unit` |
| Format dirty PHP with Pint | `vendor/bin/pint --dirty` |
| Type-check TypeScript | `npx tsc --noEmit` |
| Lint frontend | `npm run lint` |
| Auto-fix frontend lint/format | `npm run lint:fix` |
| Build frontend assets | `npm run build` |
| Run migrations | `php artisan migrate` |
| Show migration status | `php artisan migrate:status` |
| Roll back last migration batch | `php artisan migrate:rollback --step=1` |
| Dump development SQLite database | `composer db:dump` |
| Restore development SQLite database | `composer db:restore` |
| Generate a Laravel class | `php artisan make:model Foo --no-interaction` or the matching `make:*` command |

Important check rules:

- `npm run lint` and `tests/Unit/NoCommentsTest.php` fail on comments in code.
- `tests/Unit/AgentDocsTest.php` fails when docs in `.agents/`, `docs/` or `AGENTS.md` name a path that does not exist, or when PHP/TS/TSX code examples in those docs contain comments.
- Never run `npm run build` while feature tests are running. The build replaces the Inertia asset manifest and tests fail with `Unexpected Inertia asset version`.
- Run the narrowest check first while developing, then Pint, TypeScript, lint and the relevant tests before finishing.
- Never report a check as passed unless you actually ran it.
- Destructive commands such as `migrate:fresh` and `db:wipe` require explicit approval.

## 6. Database and migrations

Development uses `database/database.sqlite`. Tests use in-memory SQLite configured in `phpunit.xml`.

Rules:

- Create migrations with `php artisan make:migration ... --no-interaction`.
- Never edit a deployed migration or one that has already run in shared environments. Add a new migration instead.
- Older migrations up to 2026-12-23 contain comments and are exempt from `NoCommentsTest`. New migrations must have no comments, including descriptions generated by Artisan; delete those generated comments.
- Use `foreignId(...)->constrained()` with an explicit delete rule, and index columns you filter, join or sort by.
- Add unique constraints in the database as well as validation rules.
- Give every migration a working `down()`.
- On populated tables, add columns nullable, backfill data in the migration or a command, then enforce constraints in a later step.
- Store relational data in tables, not JSON. Use soft deletes only for a real business reason.
- Money uses decimal columns, never floats. Common precision is `decimal(10, 2)` or `decimal(12, 2)`; unit costs sometimes use `decimal(12, 4)`.
- Preserve existing data and consider locks for large or concurrent changes.
- A partial unique index, such as the one enforcing one active visit per patient and the one on non-voided supplier invoice numbers, may need to be recreated after a migration that rebuilds its table.

Permission migrations are extra migrations on existing databases:

1. Add the permission case to `app/Enums/Permission.php` and to `groups()` if it is assignable in Settings > Roles.
2. Mirror the name in `resources/js/types/permission.ts`.
3. Add a migration that calls `forgetCachedPermissions()`, uses `firstOrCreate` on Spatie's `Permission`, optionally gives it to a starting role, and clears the cache again. Examples: `database/migrations/2026_12_24_000009_add_void_billing_permission.php` and `database/migrations/2026_12_24_000018_add_stock_permissions.php`.
4. `RoleSeeder` creates starting roles only on its first run; it never updates existing roles. Use a migration or Settings > Roles to grant a new permission on an existing database.

Seeders and factories:

- `database/seeders/DatabaseSeeder.php` is the main development seed. It calls `RoleSeeder` and `GazetteerSeeder`, seeds medicine instructions, medication routes, units and diagnostic tests, then calls `DefaultAdminSeeder`.
- Keep seeders idempotent with `firstOrCreate` where rerunning is expected.
- Factories exist for `User`, `Patient`, `Medicine` and `MedicineBatch` in `database/factories/`.
- Use `User::factory()->admin()` for an all-permission test user, and plain `User::factory()` for a user with no role and no permissions.
- Add `HasFactory` to a model only after its factory exists.

Storage and uploads:

- The configured default disk is private `local` at `storage/app/private`. Patient attachments live under `storage/app/private/patient-attachments` and are served through an authorized controller route, not the public disk.
- Patient attachment view/delete must check ownership, as `PatientController::deleteAttachment` does.
- Validate upload type and size, use generated storage names, and keep private files off the public disk.

## 7. Permissions and roles

Permissions use Spatie Laravel Permission. Names are snake_case `{action}_{resource}`, for example `view_patient`, `create_unit`, `void_billing`. Never use dots, hyphens, spaces or camelCase. Check permissions, not role names; roles only group permissions.

Where permissions live:

- `app/Enums/Permission.php`: source of truth for PHP code and assignment groups. Admin-only permissions such as `manage_role`, `manage_user` and `view_component` stay out of `groups()`.
- `resources/js/types/permission.ts`: exact mirror of the enum, checked by `tests/Feature/RoutePermissionTest.php`.
- `database/seeders/RoleSeeder.php`: starting roles and their initial permissions.
- `routes/web.php`: every signed-in route has `->can('permission')` or `->middlewareFor(..., 'can:permission')`. The only exceptions are listed in `WITHOUT_PERMISSION` in `tests/Feature/RoutePermissionTest.php`.
- Backend controllers: filter props per permission before sending data to a page. Hiding a tab or button in React is not authorization.
- Frontend: `usePermissions().can('permission')` hides actions, buttons, tabs and sidebar items. `resources/js/config/navigation.ts` entries carry a `permission`.
- Modal content renders outside the Inertia page, so pass any permission results it needs as props instead of relying on page context.

Authorization behavior:

- Admin passes every check through `Gate::before` in `app/Providers/AppServiceProvider.php`.
- The Admin role cannot be edited or deleted, and `User::isLastActiveAdmin()` protects the last active admin.
- A user without a role lands on Help and sees the forbidden page for denied pages.
- Routes without a request class can call `Gate::authorize(...)`; the project does not use policies by default. Existing requests usually omit `authorize()` because routes check permissions, unless a record needs an extra ownership rule.
- A record nested under a parent must belong to that parent or return 404. Check the parent id in route methods and in validation rules. See `tests/Feature/PatientRecordOwnershipTest.php`.
- Autocomplete endpoints allow only models listed in `AutocompleteController::PERMISSIONS`. Add the model there and use the `Autocompletable` trait on the model.

## 8. Coding style

Full rules are in `.agents/skills/code-style/SKILL.md`. Existing formatter and lint config win: Pint, Prettier, ESLint and TypeScript. Never reformat unrelated code.

Core rules:

- No comments in PHP, TS, TSX, CSS or Blade. Only PHPDoc types (`@return`, `@var`, array shapes, generics) and tool directives such as `@ts-expect-error` or `eslint-disable-next-line` are allowed. Delete comments generated by `php artisan make:*`. ESLint and `tests/Unit/NoCommentsTest.php` enforce this.
- Use blank lines around control flow: one blank line above and one below every `if`, `switch`, `match`, `for`, `foreach`, `while`, `do`, `try` block. Same spacing around functions and methods; never blank lines immediately inside braces.
- Use braces even for single-line blocks. Break long chains one call per line. No trailing spaces; one final newline.
- PHP follows PSR-12 with 4 spaces. TypeScript follows Prettier/ESLint with 2 spaces, single quotes, trailing commas and semicolons.
- Keep lines around 100-120 characters where practical.

Naming:

| Thing | Style | Example |
|---|---|---|
| Model / table | singular Pascal / plural snake | `VaccineCourse` / `vaccine_courses` |
| DB columns and Laravel props | snake_case, not remapped | `created_at` |
| Controller / policy | singular | `PatientController` |
| Form Request | verb + model | `StorePatientRequest`, `UpdatePatientRequest` |
| Route URI / name | plural kebab / dotted | `patients.vaccine-courses.store` |
| Permission | snake_case action_resource | `view_patient` |
| Component / file | PascalCase / kebab-case | `PatientForm` in `patient-form.tsx` |
| Hook, helper, variable | camelCase | `useDebouncedSearch`, `formatDob` |
| Component props | one `type Props` per file | `type Props = { unit?: IUnit }` |
| Model/form interfaces | `I` prefix in `interfaces/` | `IPatient`, `IPatientFormData` |
| Booleans | is/has/can prefix | `isProcessing`, `canEdit` |
| Handlers | `handleX` / `onX` | `handleDelete`, `onPatientSaved` |
| Modal opener | `openX` | `openPatientForm` |

TypeScript/React rules:

- `type Props` for component props; `interface` for models and form data. No `React.FC`.
- `import type` for types. Never use `any`; use `unknown` and narrow.
- `const` by default. Use `===`, early returns, optional chaining and nullish coalescing.
- Static JSX props use double quotes without braces: `<Head title="Units" />`; static text is plain JSX, not `{'Units'}`.
- One main component per file; small private helpers may stay. Stable ids as list keys.
- State stays local; derive values during render instead of storing them. No `useMemo`/`useCallback` by default unless measured or required for stability.
- `useEffect` only for external sync such as timers, subscriptions or DOM work; never fetch page data with `useEffect`. Use Inertia props and deferred props.
- Import MUI icons by their exported names; do not alias icons to another name.
- TSX file order: imports (packages, then `@/...`, then relative), `type Props`, constants and pure helpers, main component as an arrow function, `export default`. Separate groups with one blank line.
- Keep each expression once; create/edit share one form component with an optional model argument. Name repeated or complex conditions. Destructure `{ row }` instead of casting. Reuse `hooks/`, `utils/` and `components/` before writing a new helper.

Backend rules:

- Controllers stay thin. Anything with several write steps or two callers moves to `app/Services/`.
- Every write uses a Form Request with `validated()`/`safe()`, authorization through routes and Form Requests, redirect and a feature test.
- Type parameters, properties and return types. Use constructor injection and early returns. No magic values: use enums or constants.
- Use `#[Fillable([...])]` or `$fillable` as siblings do; keep owner and privilege columns out unless they are set intentionally.
- Type relations with generics: `/** @return BelongsTo<User, $this> */`. Cast enums, datetimes, decimals and hashes through `casts()`.
- Eager load what a page renders; use `withCount`/`withExists` instead of loading relations to count. Allowlist sort columns and directions. Paginate growing lists with `->withQueryString()` and a unique tiebreaker.
- Prefer named routes through `route()`; never hardcode URLs or edit generated files.
- English-only strings, written inline. No translation keys or locale files.

## 9. UI and style guide

Full MUI rules live in `.agents/skills/mui/SKILL.md`; form rules live in `.agents/skills/forms/SKILL.md`. The patient list and patient form are the reference files: `resources/js/pages/patients/index.tsx` and `resources/js/components/patients/patient-form.tsx`. For a small CRUD module, copy the `units` module end to end: `resources/js/pages/units/index.tsx` and `resources/js/pages/units/partials/create-or-edit.tsx`.

Layout and styling:

- Use MUI components directly. `Button` and `IconButton` have no wrapper components; their look lives only in `resources/js/theme.ts`. Never set button colors, font size, padding or radius in `sx`.
- Put one-off styles in `sx`; use theme tokens such as `color: 'text.secondary'`, `bgcolor: 'background.paper'`, `borderColor: 'divider'`, `p: 2`, `borderRadius: 1`. No raw hex values outside `theme.ts`.
- Use `Stack` for one direction, `Grid` for two dimensions, `Box` otherwise. MUI 9 Grid uses `<Grid container spacing={2}><Grid size={{ xs: 12, md: 6 }}>`, not `item` or `xs={12}`.
- Typography: page title `h5`, section title `h6`, card title `subtitle1`, body `body1`, secondary `body2`, supporting `caption`.
- Card content padding is `p: 2`; inline elements outside list toolbars use `gap: 1`. Long text in flex rows needs `minWidth: 0` and `noWrap`.
- Responsive styles use `sx` breakpoints unless the rendered tree differs. Keep global styles, keyframes and print rules in `resources/css/app.css`. Printouts share `print-heading.tsx` and `print-toolbar.tsx` in `resources/js/pages/patients/partials/`.
- Status labels and colors live in `resources/js/config/status-badges.ts` (`ORDER_STATUS`, `DOSE_STATUS`, `PAYMENT_STATUS`, `STOCK_WARNING`, `VACCINATION_STATUS`, `APPOINTMENT_STATUS`, ...). Add or reuse a status there; never color a status chip inline.
- The app is light only. Do not add dark mode, color schemes or theme CSS variables.

List page anatomy:

- Page `Box`: `sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}`.
- Header row: title `h5` on the left, controls on the right with `display: 'flex'`, `alignItems: 'center'`, `gap: 2`.
- `SearchBar` first with placeholder `Search <plural resource>`, then a contained `New <Resource>` button with `Add` icon at `fontSize: 16`.
- Wrap `DataGrid` in a `Box` with `sx={{ flex: 1, mt: 3, minHeight: 0 }}`; grid uses `sx={{ height: '100%' }}`.
- Server pagination via `usePagination`; debounced search via `useDebouncedSearch`; do not write manual `router.get` for paging or search in the page.
- `GridColDef<T>[]`: `valueGetter` for text, `renderCell` for JSX, `getActions` for row actions. Use stable keys and labels that name the record. Show actions in order: view, edit, delete.
- Wrap create/edit/delete actions with `can('permission')` and end the action list with `.filter((action) => action !== false)`.
- Leave missing optional values empty in the grid rather than inventing placeholders.

Forms, modals and dialogs:

- Data entry uses React Hook Form and shared fields from `resources/js/components/forms/`: `input`, `number`, `select`, `textarea`, `date`, `date-time`, `password`, `checkbox`, `checkbox-group`, `autocomplete`, `multi-autocomplete`, `server-autocomplete`. Never repeat `useController` + `TextField` in a page.
- Every field has a default value: `''`, `false`, `null` or `[]`, never `undefined`. Use `getDefault<Model>Values(model?)` for create and edit.
- Client rules cover required and format only; Laravel validates everything again. `date` shows and submits `DD-MM-YYYY`; pass `valueFormat="YYYY-MM-DD"` when the server expects `Y-m-d`, without changing the visible format.
- Use an `isProcessing` state, not RHF `isSubmitting`, because Inertia visits do not return a promise. Disable submit while processing.
- Server errors for visible fields go through `setError`. Server errors for keys not present in the form go to `root` and show in an `Alert`; use `setServerErrors` from `resources/js/utils/server-errors.ts`.
- Open forms with `openModal` and confirmations with `openAlert` from `useModal()`. `openModal` supplies the title and close button, so the form renders only its content and actions. Shared modal sets `preventClickAway: true`; modal width is `sm` for a few fields and `4xl` for a wide two-column form.
- Form content uses `DialogContent dividers`, section titles `Typography variant="h6"`, and `Grid container spacing={3}`. `DialogActions` comes after content: Cancel (`outlined`, `color="secondary"`) first, then Save/Create (`contained`, `Save` icon, `fontSize: 16`).
- Confirmation wording and variants are in `.agents/skills/mui/references/dialogs.md`. Typically `openAlert` uses `variant: 'danger'`, a title naming the record, and a verb-plus-noun confirm button.
- Link to internal pages with `<Link component={Link as React.ElementType} href={route(...)}>` from `@mui/icons-material`/Inertia as existing pages do, or use `router.visit`. Never hardcode URLs.
- Every data screen handles loading (`Skeleton` or disabled actions), empty state with next action, error with recovery, and success through server flash.

Accessibility and interaction:

- Every `IconButton` needs an `aria-label`. Never convey status by color alone. Keep focus outlines and keyboard access.
- Inputs need visible labels; placeholders are not labels.
- Static English text only. Do not use `{' '}` or `&nbsp;` for spacing; use flex `gap` or margins.
- Check the removed MUI APIs reference at `.agents/skills/mui/references/removed-apis.md` before copying older MUI snippets.

## 10. Adding a feature

Use the smallest coherent change. Reuse existing patterns and touch only related files.

### A. New settings CRUD module, small fields

Follow the `units` module: `resources/js/pages/units/index.tsx` and `resources/js/pages/units/partials/create-or-edit.tsx`; backend `app/Http/Controllers/UnitController.php`, `app/Http/Requests/StoreUnitRequest.php`, `app/Http/Requests/UpdateUnitRequest.php`; test `tests/Feature/MedicineSettingsTest.php`.

Backend checklist:

1. Create the migration in `database/migrations/` (table, foreign keys, indexes, unique constraints, working `down()`). Update the model.
2. Add the model in `app/Models/` with the same naming, casts, relations and scopes as siblings. Add a factory in `database/factories/` only if tests or seeders need it, then add `HasFactory`.
3. Add `Store<Model>Request` and `Update<Model>Request` in `app/Http/Requests/`. Use array rules, `Rule::unique()->ignore($model)` for updates, and check ownership/access for foreign ids.
4. Add permissions if the module needs new ones: enum case, mirrored TypeScript union, migration for existing databases, optionally starting-role assignment.
5. Add the controller in `app/Http/Controllers/` with typed `Response` for `index` and `RedirectResponse` for writes. `index` returns the paginator with `withQueryString()` and `search`. Writes use `validated()` and redirect with a flash message.
6. Register named routes in `routes/web.php` inside the `auth` group with a permission on each route. Forms open in a modal, so usually only `index`, `store`, `update` and `destroy` routes exist; no `create` or `edit` route.
7. Write or extend the feature test, then run it.

Frontend checklist:

1. Add `I<Model>` and `I<Model>FormData` in `resources/js/interfaces/` and export them from `resources/js/interfaces/index.ts`.
2. Build `resources/js/pages/<module>/index.tsx` the same way as the patient/units list: `Head`, header with `SearchBar` and New button, server DataGrid, `useDebouncedSearch`, `usePagination`, `usePermissions`, `open<Model>Form`, `handleDelete`.
3. Build `resources/js/pages/<module>/partials/create-or-edit.tsx` with RHF, shared form fields, default values, and the standard Inertia submit options. Use the `forms` skill.
4. Add the sidebar entry with its permission in `resources/js/config/navigation.ts` for a top-level page or Settings child.
5. Add any new status label/color to `resources/js/config/status-badges.ts`; add options constants near the page or in `resources/js/config/`.
6. Run type-check and lint; fix only your files.

Also update tests and permissions so `RoutePermissionTest`, `PageDataPermissionTest` where relevant, and the module feature test pass.

### B. New patient section or visit tab

Read `.agents/skills/inertia-react/SKILL.md` for the exact patient page steps and match existing tabs. In summary:

1. Backend: add routes in `routes/web.php` with permissions, Form Requests and controller. If the data loads on the patient page, add an `Inertia::defer` prop in `PatientController::show`, only when the user has the section permission, and wrap data in the matching deferred group.
2. Frontend: for a patient section, add it to `PATIENT_SECTIONS` in `resources/js/pages/patients/show.tsx`, to the `PatientSection` type and switch in `resources/js/pages/patients/partials/patient-section-content.tsx`. For a visit tab, add it to the tab list and switch in `resources/js/pages/patients/partials/tabs/visit-history/partials/visit-tabs.tsx`; use `requiresIpd` if it only applies to IPD visits.
3. Wrap tab content in `<Deferred fallback={<TabLoading />}>`. A paginated tab reads its page through the shared `page` query parameter; changing the visible section/tab uses `changePatientView()` from `resources/js/pages/patients/partials/patient-navigation.ts` so `page` and `search` reset appropriately.
4. Cover the new prop in `tests/Feature/PageDataPermissionTest.php` and the write endpoints in a module feature test. Add `PatientController::show` helper methods in the same style as existing tabs.
5. Add interfaces, page partials and any shared components only if a second module needs them.

### C. New domain rule or cross-cutting feature

- Business logic spanning several writes goes in `app/Services/`, not a controller or model static method. Call it inside the same `DB::transaction()` as the related save when the invariant spans records.
- Add or update the model, migration, Form Request, routes, controller, interfaces, page/partials and tests.
- If a new model joins the billing morph map, add its alias in `app/Providers/AppServiceProvider.php` and use the `Billable` trait where appropriate.
- If a new model is autocompletable, use `Autocompletable` and list its permissions in `AutocompleteController::PERMISSIONS`.
- If a new enum/status is added, mirror its labels in `resources/js/config/status-badges.ts` or the matching option config and cover it in tests.
- If a dashboard block is added, filter its data by permission in `DashboardController` and add the matching partial under `resources/js/pages/dashboard/partials/`.
- If a new shared helper or field is needed, put it in `resources/js/hooks/`, `resources/js/utils/` or `resources/js/components/forms/` only when reused. Update the owning skill and `AGENTS.md` when a shared convention or path changes.

### D. New Artisan command or import

Place spreadsheet parsers in `app/Imports/`. For an import that runs during setup, follow `database/seeders/GazetteerSeeder.php` and `app/Imports/GazetteerImport.php`. Test with temporary files or fakes as in `tests/Feature/GazetteerSeederTest.php`. Update `docs/dev.md` when the import is part of setup or maintenance.

## 11. Domain rules not to bypass

Read `GLOSSARY.md` and `docs/adr/` before changing appointments, visits, vaccine courses, medicine stock or billing. Use glossary terms in names and UI text.

- Billing: `app/Services/BillingService.php` owns every money rule. Consultations, medicine dispensings, para clinic requests and vaccine doses create charges; controllers call the service inside the same transaction as the clinical save. Do not write charges, invoices, payments or discounts elsewhere. Invoices and payments are never edited or deleted, only voided with a reason. Status and balance are calculated, not stored. Services on an active invoice cannot change price or be deleted until the invoice is voided; send `invoice_lock` to the page and block changes server-side with `ensureNotInvoiced()`.
- Stock: `app/Services/StockService.php` owns every stock change. Batches carry expiry dates; stock movements are permanent records and are never edited or deleted. `dispense()` takes from the batch that expires first and returns `false` when stock is too low. Stock warnings are calculated through `Medicine::withStockWarnings()`, `whereStockWarning()` and the `StockWarning` enum. Medicines with stock history cannot be deleted, change unit or lose their unit. Stock adjustment reasons live in `App\Enums\StockAdjustmentReason` and are mirrored in `resources/js/interfaces/medicine-batch.ts`. Show medicine labels with the `label` attribute, which includes name, strength and dosage form. A new table with `medicine_id` must be added to `Medicine::REFERENCING_TABLES`.
- Vaccination: new work uses `VaccineCourse` and `VaccineCourseDose`. `PatientVaccination`, `PatientVaccinePackage` and `VaccinationVisitOutcome` are legacy records; do not write to them. Standard dose dates are calculated by `VaccinationStatusService::standardDates()` and rechecked on save. Doses are handled in order: only `VaccineCourse::nextDose()` can be recorded or waived; lock the course row and reject a stale dose id as `VaccineCourseController::update` does. Corrections require `correct_vaccination` and record `corrected_by` and `corrected_at`. Recording a dose charges through `BillingService::chargeDose()`.
- Appointments: `app/Services/AppointmentService.php` owns booking and every status change. Statuses come from `App\Enums\AppointmentStatus`, labels from `APPOINTMENT_STATUS` in `resources/js/config/status-badges.ts`. "Not updated" is calculated (Scheduled with a past date), never stored. A doctor or patient cannot hold two Scheduled appointments at the same date and time. `arrive()` works on the appointment day and starts or links the active visit, except for a vaccination appointment, which gets no visit. `User::doctors()` lists active users who can create consultations, not a hardcoded role.
- Visits and medication: a patient has at most one active visit, enforced by the partial unique index `visits_one_active_per_patient`. Start a visit only with `Patient::startVisit()` inside a transaction and handle the index error as `VisitController::store` does. Visits start as OPD; `admit` makes them IPD; only active visits can be admitted or closed. A medication order has one pending dose at a time; recording it as provided, missed or refused creates the next dose with `MedicationOrder::generateNextDose()`, or completes the order. PRN orders do neither. Log every order/dose change with `MedicationAudit::log()`.
- Dates and time: the app timezone is UTC. For a clinic calendar date such as "today", use `now(config('app.clinic_timezone'))`. A clock time such as an 08:00 dose is clinic time: build it in the clinic timezone, then convert to the app timezone before saving, as `MedicationOrder::generateNextDose()` does.

## 12. Testing

Tests are PHPUnit classes in `tests/Feature/*Test.php` and `tests/Unit/*Test.php`, using `RefreshDatabase` and `test_snake_case` method names. Read `.agents/skills/testing/SKILL.md` before writing or changing tests.

Reference test: `tests/Feature/MedicineSettingsTest.php` covers search, writes, validation and guests for several settings modules through one data provider.

For every endpoint, cover:

1. Guests are redirected to login.
2. An allowed user succeeds with the expected redirect, flash and database state.
3. A user without permission gets 403 and data does not change; for records with ownership, another user gets 403 or 404 and nothing changes.
4. Invalid input sets session errors and saves nothing.
5. Lists cover scoping, search and pagination.
6. Multi-step/concurrent writes cover rollback and edge cases.

Useful patterns:

- `$this->actingAs(User::factory()->admin()->create())` for a fully permitted user.
- `User::factory()->create()->assignRole('Nurse')` for one starting role.
- `assertInertia(fn (Assert $page) => $page->component('units/index')->has('units.data', 1))`.
- Deferred props: `->missing('stats')->loadDeferredProps(fn (Assert $page) => $page->has('stats'))`.
- Partial reload: `->reloadOnly('logs', fn (Assert $page) => $page->has('logs'))`.
- Flash: `->assertSessionHas('success', 'Unit created successfully')`.
- Date logic: freeze time with `$this->travelTo(...)`.
- Fake external work with `Queue::fake()`, `Mail::fake()`, `Storage::fake()`, `Http::preventStrayRequests()` plus `Http::fake()`.
- New signed-in route without permission must be added to `WITHOUT_PERMISSION` in `tests/Feature/RoutePermissionTest.php`, with a good reason.
- Credential, upload and export endpoints should be throttled where siblings are.

Guardrail tests:

- `tests/Unit/NoCommentsTest.php`: no comments in application PHP, new migrations, CSS or Blade. Only type PHPDoc and tool directives are exempt.
- `tests/Unit/AgentDocsTest.php`: every path named in `.agents/`, `docs/` and `AGENTS.md` must exist, every skill must be listed in `AGENTS.md`, and PHP/TS/TSX code blocks in those docs must have no comments.
- `tests/Feature/RoutePermissionTest.php`: every signed-in route needs a known permission, and `App\Enums\Permission` must match `resources/js/types/permission.ts`.
- `tests/Feature/PageDataPermissionTest.php`: patient and visit pages send only data the signed-in role may see.

Do not mock Eloquent. Assert behavior, not internals. For a bug fix, write the failing test first. Never weaken or delete a test to make it pass.

## 13. Files and folders: hot, warm and cold

Based on the repository shape and git history, these areas take the most work. Use the list to know where a change will ripple and where extra care is needed.

### Hot: touched often by feature work

| Path | Why it changes | Watch out |
|---|---|---|
| `routes/web.php` | Every new page, action or nested resource adds routes here. It is one of the most frequently changed files. | Every signed-in route needs a permission; use resource `middlewareFor`; nested records must check parent ownership; no queries in route files. |
| `app/Enums/Permission.php` and `resources/js/types/permission.ts` | Every new permission changes both files together. | `RoutePermissionTest` fails if they differ or if an assignable permission is duplicated or missing from groups. |
| `app/Http/Controllers/PatientController.php` and `resources/js/pages/patients/show.tsx` | The patient page is the main clinical workspace; new tabs and data load here. | Filter deferred props by permission; update `PageDataPermissionTest`; keep helpers small; avoid N+1. |
| `resources/js/pages/patients/index.tsx` | List baseline for patients and reference for other lists. | Match the list conventions; do not restyle untouched modules. |
| `resources/js/config/navigation.ts` | New top-level pages or Settings entries. | Every entry needs the right route name and permission. |
| `resources/js/interfaces/index.ts` | New model/form interfaces must be exported. | Avoid duplicate exports and keep `I` naming. |
| `resources/js/config/status-badges.ts` | New statuses and warning badges. | Reuse or add labels/colors here, not in page `sx`. |
| `app/Services/BillingService.php`, `app/Services/StockService.php`, `app/Services/AppointmentService.php`, `app/Services/Vaccination/VaccinationStatusService.php` | Domain rules for money, stock, appointments and vaccination. | Do not bypass these services from controllers or pages; use transactions and invariants described above. |
| `app/Models/Patient.php`, `app/Models/Visit.php`, `app/Models/Medicine.php`, `app/Models/VaccineCourse.php`, related models | Relations, scopes, labels, calculated attributes and small domain methods. | Keep casts and money decimals correct; check N+1 and `withStock`/`withStockWarnings`; keep legacy vaccination models read-only. |
| `resources/js/components/forms/`, `resources/js/hooks/`, `resources/js/utils/` | Shared fields, hooks and helpers used across modules. | Changes affect many pages; keep backward compatibility and run TypeScript plus lint. |
| `tests/Feature/RoutePermissionTest.php` and `tests/Feature/PageDataPermissionTest.php` | Guardrails updated for new routes and page data. | Add cases when a new route or permission-filtered prop appears. |
| `AGENTS.md`, `.agents/skills/` | Conventions and skill docs. | When a shared file, helper, path or pattern changes, update every matching reference; `AgentDocsTest` checks paths. |

### Warm: change when the task needs it

| Path | When to touch |
|---|---|
| `app/Http/Requests/` | Every write endpoint; follow the sibling request style and validate foreign ids against accessible records. |
| `app/Http/Controllers/` other than `PatientController` | New module or endpoint. Keep controllers thin and redirect writes with flash. |
| `app/Providers/AppServiceProvider.php` | Billing morph map aliases, global gates or Vite prefetch configuration. |
| `database/seeders/RoleSeeder.php` | Starting roles and first-run permissions only. Existing databases need a migration or Settings > Roles. |
| `resources/js/pages/<module>/` | New page, partial or tab for the module. Use kebab-case files and folders. |
| `resources/js/components/patients/patient-form.tsx` | Patient fields, validation layout or dependent address fields change. |
| `resources/js/layouts/sidebar.tsx` | Sidebar chrome, account menu or responsive behavior; nav entries belong in `resources/js/config/navigation.ts`. |
| `resources/js/theme.ts` | App-wide visual change or new theme token/default. Avoid for one-off page styling. |
| `resources/js/app.tsx` | Boot providers, layout assignment or Inertia setup changes. |
| `config/app.php` | Rarely, for timezone or app-level config; the clinic timezone is here. |
| `config/filesystems.php` | Storage disk or upload location changes. |
| `bootstrap/app.php` | Middleware registration and exception rendering changes. |
| `composer.json` / `package.json` | Only with approval for a new dependency or script change; lockfiles only when dependencies intentionally change. |
| `tests/Feature/MedicineSettingsTest.php` | Adding another small settings CRUD module to the shared data provider. |
| `docs/dev.md`, `docs/developer-guide.md` | Setup, commands, workflow or architecture guidance changes. |

### Cold: rarely or never touch

| Path | Guidance |
|---|---|
| `routes/auth.php`, auth controllers in `app/Http/Controllers/Auth/`, auth pages in `resources/js/pages/auth/` | Breeze scaffold; change only for authentication/password/reset work. Registration is not routed. |
| `resources/js/pages/profile/`, profile requests | Only when profile/account behavior changes. |
| `resources/views/app.blade.php` | Root Inertia template; touch only for asset/meta/root markup changes. |
| `resources/css/app.css` | Global CSS, keyframes and print rules only; keep page styles in MUI `sx`/theme. |
| `resources/js/components/ui/input.tsx`, `select.tsx`, `textarea.tsx`, `checkbox.tsx`, `autocomplete.tsx` | Unused leftovers; use `resources/js/components/forms/` instead. Do not build new code on these. |
| `resources/js/components/ui/modal/`, `toast/`, `table/` | Shared infrastructure; touch only when changing modal/toast/table behavior for all consumers. |
| Old migrations in `database/migrations/` | Never edit deployed migrations. Add a new migration. Files up to 2026-12-23 are historical and may contain comments. |
| `app/Models/PatientVaccination.php`, `PatientVaccinePackage.php`, `VaccinationVisitOutcome.php` and their legacy tables | Read-only legacy vaccination records; do not write to them. |
| `resources/js/components/ui/breeze-modal.tsx` and other scaffold leftovers | Keep only if still referenced; do not extend casually. |
| `database/database.sqlite`, `database/backup.sql`, `storage/`, `public/build/`, `public/hot` | Local runtime/build data; do not edit or commit. Use `composer db:dump` / `composer db:restore` for deliberate snapshots. |
| `vendor/`, `node_modules/` | Never edit or commit. Install through Composer/npm. |
| `.env`, keys, tokens, IDE files (`.idea/`, `.vscode/`), `.phpunit.result.cache` | Local only; never commit secrets or local state. |
| `PLAN.md` | Old design note, not a description of current code. Read `GLOSSARY.md` and `docs/adr/` instead. |
| `start-server.bat`, `start-server-hidden.vbs`, `tailLogs.ps1` | Legacy local helper scripts; do not treat as the project run workflow. |

## 14. Finishing checklist

1. Define done before editing: visible result, what must not change, and how to check it.
2. Read the related model, controller, request, migration, page, partial, tests and the matching skill files.
3. Plan the smallest coherent change, including DB changes, validation, authorization, permissions, tests and compatibility.
4. Implement with existing patterns; do not restyle unrelated modules.
5. Run narrowest checks first:
   - `php artisan test tests/Feature/<Name>Test.php` or `php artisan test --filter=<test_name>`
   - `php artisan test tests/Unit`
   - `vendor/bin/pint --dirty`
   - `npx tsc --noEmit`
   - `npm run lint` (use `npm run lint:fix` for your files; avoid reformatting unrelated files)
   - `npm run build` only when not running feature tests concurrently
6. Review the diff: authorization, N+1, data integrity, no comments, no hardcoded URLs, no `any`, no `$request->all()`, no unrelated formatting.
7. Sync docs: if you rename, move or delete a file or helper, or change a shared pattern, search `AGENTS.md`, `.agents` and `docs` for the old name and update every match. Update the owning skill if a convention changed.
8. Report what changed, files changed, DB changes, skills/docs updated, checks run and remaining risks.

## 15. Git and commits

Configure hooks once during setup:

```bash
git config core.hooksPath .githooks
```

`.githooks/commit-msg` checks every commit message:

- Start with a capitalized plain verb: `Add`, `Fix`, `Remove`, `Rename`, `Move`, `Refactor`, `Update`. Not `Added`, `Adds` or `Adding`.
- No tag or prefix such as `[TASK]`, `[RFT]` or `feat:`.
- Subject at most 50 characters, no final period. Leave a blank line before the body.
- Body lines wrap at 72 characters and use concise `- ` bullets when a body is needed.
- Name what changed: `Validate patient phone number`, not `Fix bug`.
- Never commit with `--no-verify`. If a hook rejects a message, fix the message and create a new commit; do not amend a failed commit.
- Stage explicit paths only; never commit `.env`, secrets, `vendor/`, `node_modules/`, `public/build/`, `database/database.sqlite`, uploads, IDE files or unrelated user changes.
- Commit only when the user explicitly asks. Follow `.agents/skills/committing/SKILL.md` for the full workflow.

## 16. Further reading

- `AGENTS.md`: project rules, skill router and workflow.
- `docs/dev.md`: short setup, run and check reference.
- `.agents/skills/code-style/SKILL.md`: detailed PHP/TS/React formatting and naming.
- `.agents/skills/laravel-backend/SKILL.md`: routes, controllers, requests, models, migrations, authorization, caching, security and domain-specific backend rules.
- `.agents/skills/inertia-react/SKILL.md`: pages, props, shared data, navigation, deferred props, layouts, flash and Ziggy.
- `.agents/skills/forms/SKILL.md`: React Hook Form and MUI form field rules.
- `.agents/skills/mui/SKILL.md` and `references/`: MUI 9 usage, layout recipes, dialogs, DataGrid and removed APIs.
- `.agents/skills/crud-module/SKILL.md`: CRUD module checklist and patient consistency rules.
- `.agents/skills/testing/SKILL.md`: PHPUnit patterns and guardrail tests.
- `.agents/skills/committing/SKILL.md`: safe staging and commit message rules.
- `GLOSSARY.md`: clinic terms to use in names and UI.
- `docs/adr/0001-invoices-for-patient-billing.md`: why billing is patient-level with numbered invoices.
- `docs/adr/0002-stock-in-batches-with-permanent-records.md`: why stock uses batches and permanent movements.
- `PLAN.md`: historical design note only; do not rely on it for current behavior.
