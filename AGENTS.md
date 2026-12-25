# Agent Guide: Laravel + Inertia React + MUI Clinic App

## Stack
Clinic management app. Laravel 13 / PHP 8.5, Inertia 3 + React 19 + TypeScript strict, MUI 9 + MUI X DataGrid 9, React Hook Form 7, Spatie Permission 8, Ziggy 2, openspout/openspout, SQLite, npm, PHPUnit. No Pest, no static analyzer (PHPStan/Larastan), no Wayfinder. Exact versions are in `composer.lock` and `package-lock.json`. Setup, run and check commands live in `docs/dev.md`; read `docs/developer-guide.md` for the codebase tour, conventions and workflows.

## Precedence
User request > explicit rules in this file (especially Never) > matched skill > nearest sibling files.

## Skills: load by file path
Skills are plain files under `.agents/skills/`; the skill tool does not auto-load them. Read only the rows that match the task.

| Task | Read |
|---|---|
| Any new or edited PHP/TS/TSX/CSS | `.agents/skills/code-style/SKILL.md` |
| Routes, controllers, Form Requests, models, migrations, permissions, queues, cache, auth | `.agents/skills/laravel-backend/SKILL.md` |
| Pages, pages layout, props, navigation, hooks, shared types | `.agents/skills/inertia-react/SKILL.md` |
| Any form, input field, form dialog, login page | `.agents/skills/forms/SKILL.md` |
| Components, theme, `sx`, layout recipes, DataGrid, dialogs, accessibility, MUI docs lookup | `.agents/skills/mui/SKILL.md` |
| New or edited list page, or list/create/edit/delete module | `.agents/skills/crud-module/SKILL.md` + `laravel-backend` + `forms` + `testing` + `code-style` |
| Writing, fixing or reviewing tests | `.agents/skills/testing/SKILL.md` |
| Auditing codebase or feature performance | `.agents/skills/codebase-performance-audit/SKILL.md` |
| Committing changes when the user explicitly asks | `.agents/skills/committing/SKILL.md` |
| Choosing a confirmation dialog, its variant or wording | `.agents/skills/mui/references/dialogs.md` |

## Workflow
1. **Define done**: before changing any file, know what result the user will accept. If the prompt is open-ended ("improve", "refactor", "clean up", a new feature with no behavior described) and neither it nor the conversation says what done means, stop and ask.
   - Read the target first (reading only), so the questions name real things in it.
   - Ask once, with at most 3 questions, using the question tool when there is one. Cover only what is unclear: the visible result, what must not change, how to check it. Offer concrete answers and put your recommendation first.
   - Do not ask about concrete requests ("delete `x.tsx`", "make the chip blue"), questions, commits, or when the user says "you decide"; then state the definition you chose and continue.
   - Restate the agreed definition in one to three lines, then check each line in the final report.
2. **Understand**: read the related models, controllers, requests, migrations, pages and tests, plus the matched skills.
3. **Plan**: smallest coherent change; note DB changes, validation, authorization, tests and compatibility.
4. **Implement**: reuse existing patterns; touch only related files.
5. **Verify** (narrowest first):
   - `php artisan test tests/Feature/<Name>Test.php` or `php artisan test --filter=<test_name>`
   - `php artisan test tests/Unit` (no comments in PHP, CSS or Blade; paths in agent docs exist)
   - `vendor/bin/pint --dirty`
   - `npx tsc --noEmit`
   - `npm run lint` (auto-fix: `npm run lint:fix`; fails on comments)
   - `npm run build` (never at the same time as feature tests: it replaces the asset manifest and they fail with "Unexpected Inertia asset version")
   No static analyzer is configured. Never report a check as passed unless you ran it.
6. **Review the diff**: matches the patient list/form style, security, authorization, N+1, data integrity, no unrelated formatting or comment churn.
7. **Sync the skills**: when you rename, move or delete a file or shared helper, or change a pattern a skill describes, run `grep -rn "<old name>" AGENTS.md .agents docs` and update every match in the same change. If the user corrects a convention, update the skill that owns it. When a skill and the current code disagree, check the reference file it names, follow the code, and fix the skill.
8. **Report**: what changed, files, DB changes, skills updated, checks run, remaining risks.

## Context defaults
Default read set: `app/`, `database/`, `resources/`, `routes/`, `config/`, `composer.json`, `package.json`, related files in `tests/`, and matched skill files. Read `storage/` or `public/` only when the task involves files, uploads or served assets. Search large files (`routes/web.php`, migrations) instead of reading them whole. Avoid scanning `vendor/` and `node_modules/`.

Human documentation lives in `docs/`: `docs/dev.md` is the setup, run and check reference, `docs/developer-guide.md` is the full onboarding guide and `docs/adr/` holds architecture decisions. For appointments, visits, vaccine courses, medicine stock or billing, read `GLOSSARY.md` and use its terms in names and UI text; past decisions are in `docs/adr/`. `PLAN.md` is an old design note, not a description of the current code.

## Always / Never
- Server owns data, validation, authorization and business rules; client checks are UX only.
- Every write uses a Form Request with `validated()`/`safe()`, authorization, redirect and a feature test.
- Every signed-in route checks a permission: `->can('…')`, or `->middlewareFor('store', 'can:…')` on a resource. The few exceptions are listed in `RoutePermissionTest`. Permission cases live in `App\Enums\Permission`, mirrored in `resources/js/types/permission.ts`; UI hides actions with `usePermissions()`; the server filters props per role.
- Use named routes through `route()`; never hardcode URLs or edit generated files.
- Never add comments to code. Only PHPDoc types and tool directives (`@ts-expect-error`, `eslint-disable-next-line`) are allowed. ESLint and `NoCommentsTest` enforce this.
- Never commit with `--no-verify`. Commit subjects start with a verb, have no tag and are at most 50 characters: `Add patient search`. Rules: `.agents/skills/committing/SKILL.md`.
- Use the shared RHF fields in `resources/js/components/forms/*`; never create parallel field components.
- Use MUI components and theme tokens; use `Button`/`IconButton` directly with no wrappers. Button look lives only in `resources/js/theme.ts`.
- CRUD modules match the patient baseline. Do not restyle modules the task does not touch.
- Never fetch page data with `useEffect`; use Inertia props.
- Never use `any`, `env()` outside `config/`, or `$request->all()` for writes.
- Never add a dependency, state library or framework upgrade without approval.
- Never edit a deployed migration, `vendor/` or a lockfile by hand.
- Never run `migrate:fresh`, `db:wipe` or other destructive commands without explicit approval.
- Never commit secrets or log passwords, tokens or personal data.
- English only, written inline: `->with('success', 'Patient created successfully')`. No translation keys or locale files.

## Project overrides
Where a generic pattern or skill name differs from this project, the project wins:
- **Tests**: PHPUnit classes in `tests/Feature/*Test.php`; Pest is not installed. The `testing` skill covers the patterns.
- **URLs**: Ziggy `route()`; Wayfinder (`@/actions`, `@/routes`) is not installed.
- **Forms**: use `resources/js/components/forms/*`.
- **Naming**: kebab-case files/folders, `type Props` for component props, model/form interfaces in `resources/js/interfaces/`.
- **Permissions**: Spatie Permission; `RoutePermissionTest` fails when `App\Enums\Permission` and `resources/js/types/permission.ts` differ.
- **Flash**: `ToastProvider` displays server flash; pages must not show their own success toast.
