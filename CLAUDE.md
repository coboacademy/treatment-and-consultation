# CLAUDE.md — Treatment and Consultation Clinic App

## What this project is

A single Laravel monolith with Inertia pages: a clinic management system for patient records, appointments, visits, prescriptions, dispensing, medication orders/administration, vaccination, para-clinic requests, and billing. Admins create users; there is no registration page.

## Stack and versions

- Backend: Laravel 13, PHP 8.5 (8.4 also supported), SQLite (dev + tests). Inertia 3 (inertia-laravel).
- Frontend: Inertia 3 + React 19 + TypeScript strict, Vite, MUI 9, MUI X DataGrid 9 + Date Pickers 9, React Hook Form 7, dayjs, Ziggy 2, openspout.
- Authorization: Spatie Laravel Permission 8 (names also typed in TS).
- Tests: PHPUnit 12 (Pest not installed). No PHPStan/Larastan. Pint, ESLint, Prettier, TypeScript.
- Exact versions in `composer.lock` / `package-lock.json`.

## Setup, run, test, build

```bash
composer setup          # install, hooks, .env, key, migrate, npm install, build
php artisan db:seed    # roles, gazetteer, instructions, routes, units, tests, admin (prompts for password)
php artisan db:seed --class=DefaultAdminSeeder   # admin only
composer dev           # server + queue + vite (uploads 20M/25M)
```

Tests:

```bash
composer test          # php artisan test
php artisan test tests/Feature/<Name>Test.php
php artisan test tests/Unit
vendor/bin/pint --dirty
npx tsc --noEmit
npm run lint            # npm run lint:fix
npm run build           # never concurrently with feature tests
```

## Architecture and layout

Single monolith: routes → Form Request → controller → Inertia render → React page. Pages live under `resources/js/pages/` and map to `Inertia::render()` path. Shared props from `HandleInertiaRequests`. Layouts assigned in `app.tsx` (`GuestLayout` for `auth/`, `AppLayout` otherwise). See `docs/developer-guide.md` and `AGENTS.md` for full map.

Key folders: `app/` (Models, Services, Http/Controllers, Http/Requests, Enums, Traits), `database/` (migrations, seeders, factories), `resources/js/` (pages, components, hooks, interfaces, types, config, utils, layouts, theme), `routes/`, `tests/`, `docs/`, `.agents/skills/`.

## Coding conventions

- No comments in code (PHP/TS/TSX/CSS/Blade); PHPDoc types and tool directives only. Enforced by ESLint + NoCommentsTest.
- Server owns data, validation, authorization, business rules; client checks are UX only.
- Every write uses a Form Request with `validated()`/`safe()`, authorization, redirect, feature test.
- Every signed-in route checks a permission (`->can(...)` / `middlewareFor`). Permissions in `App\Enums\Permission` mirrored in `resources/js/types/permission.ts`.
- Use Ziggy `route()`; never hardcode URLs. No Wayfinder.
- Use shared RHF fields in `resources/js/components/forms/`. MUI components + theme tokens; no wrappers around Button/IconButton; button look only in `theme.ts`.
- CRUD modules match the `units`/patient baseline; don't restyle untouched modules.
- Never fetch page data with `useEffect`; use Inertia props.
- Money uses decimal columns; clinic timezone `Asia/Phnom_Penh` for calendar dates, app TZ UTC.
- English only, inline strings; no translation keys.

## Known issues / notes

- `start-server.bat` points at a legacy path and is not the project workflow; use `composer dev`.
- `resources/js/components/ui/{input,select,textarea,checkbox,autocomplete}.tsx` are unused leftovers; use `components/forms/`.
- Legacy vaccination models (`PatientVaccination`, `PatientVaccinePackage`, `VaccinationVisitOutcome`) are read-only; new work uses `VaccineCourse`/`VaccineCourseDose`.
- Permission migrations are additive on existing databases; `RoleSeeder` only creates starting roles on first run.
- Older migrations up to 2026-12-23 contain comments and are exempt from NoCommentsTest.
- Bank payments (KHQR/ABA) not in scope.
- No registration route; admins create users in Settings > Users.

## Canonical references

- `AGENTS.md` — project rules, skill router, workflow.
- `docs/developer-guide.md` — full onboarding, commands, architecture, conventions.
- `.agents/skills/` — detailed conventions (code-style, laravel-backend, inertia-react, forms, mui, crud-module, testing, committing).