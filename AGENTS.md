# Memory

## Project Overview
See @README.md for project overview and @package.json for available npm/pnpm commands for this project.

## Context Scoping (Before Implementing Features)
When implementing a new feature, limit context reading to these directories/files:

1. `app/` — Application logic (models, controllers, services, etc.)
2. `database/` — Migrations, seeders, factories
3. `resources/` — Views, JS/TS components, CSS, frontend assets
4. `routes/` — Route definitions
5. `composer.json` — PHP dependencies and project metadata
6. `package.json` — JS/TS dependencies and scripts
7. `config/` — Configuration files
8. `storage/` — **Only read when the task involves images, files, or uploaded assets**
9. `public/` — **Only read when the task involves images, files, or publicly served assets**

## Code Style Guidelines
- Never write comments in code, and remove existing ones from any file you edit (only PHPDoc types and tool directives are allowed)
- Use descriptive variable names
- Follow existing patterns in the codebase
- Extract complex conditions into meaningful boolean variables
- Use MUI component props and conditional `sx` styles.
- Define React component props with the `type` keyword and name them `Props` (e.g., `type Props = { ... }`)

## Architecture Notes

### Frontend Folder Structure (`resources/js`)
| Folder | Holds |
|---|---|
| `hooks/` | shared hooks: `use-debounced-search.ts`, `use-pagination.ts`, `use-date-field.ts` |
| `components/ui/` | generic building blocks with no app knowledge: `modal/`, `toast/`, `table/` |
| `components/common/` | shared app components: `search-bar.tsx`, `patient-info.tsx`, `icons/` |
| `components/forms/` | React Hook Form fields |
| `utils/` | `format.ts` (display formatting), `helpers.ts` (other pure functions), `constants.ts` (shared option lists) |
| `layouts/` | `app-layout.tsx`, `guest-layout.tsx` (all `auth/` pages), `sidebar.tsx` |
| `pages/<module>/` | `index.tsx`, `show.tsx`; private parts in `partials/` |
| `types/` | auth and shared Inertia props, `form.ts` (shared field props), `.d.ts` declarations |
| `interfaces/` | one file per model, re-exported by `index.ts` |
| `config/` | `app.ts`, `navigation.ts` (sidebar items), `status-badges.ts` |

- File and folder names are kebab-case: `create-or-edit.tsx`, `use-pagination.ts`. Components stay PascalCase, functions camelCase, interfaces `IPatient`.
- Import interfaces from `@/interfaces`, and add each new file to `interfaces/index.ts`.
- `Inertia::render('auth/verify-email')` must match the page path exactly.
- Code used by one module stays in that module's `partials/`; move it to a shared folder when a second module needs it.

### CRUD Baseline Pattern (Patients)
Every module you build or are asked to align must match the patient module in architecture, code structure, naming, component patterns, business logic organization and UI/UX; the checklist is in the `crud-module` skill. The patient list and form are the canonical baseline for code style and structure. Open both before writing any list, form or CRUD page:

- **`resources/js/pages/patients/index.tsx`**: list page. Typed page props, `DataGrid` + `SearchBar`, `useDebouncedSearch`, `usePagination`, one `open<Model>Form(model?)` for create and edit, delete through `openAlert`.
- **`resources/js/pages/patients/partials/create-or-edit.tsx`**: one modal form for create and edit, driven by an optional model prop. Module-level options and `getDefault<Model>Values`, shared RHF fields, `DialogContent` + `DialogActions`.
- **Interfaces**: `IResource` and `IResourceFormData` in `resources/js/interfaces/<resource>.ts`.
- **Routes**: named `index`, `store`, `update`, `destroy` in `routes/web.php`.

`agents/skills/crud-module/SKILL.md` explains the structure; `agents/skills/forms/SKILL.md` has the submit pattern and the few parts of the patient form not to copy. `categories/`, `units/`, `medicine-instructions/` and `routes/` follow this style and are good small examples; `vaccines/` is the example for a form with nested lists. Other modules (such as `diagnostic-tests/`, `medicines/`) predate it: do not copy their style, and do not restyle them unless asked.

## Design System & Styling Guide

### Styling
- Use Material UI components and `@mui/icons-material`. Prefer component props, then `sx` for local styles.
- Use the palette, spacing and typography in `resources/js/theme.ts`. Put shared component defaults and overrides in the theme.
- Let `CssBaseline` and the theme supply the default font stack, including Siemreap for Khmer.
- Keep global styles, animation keyframes and print rules in `resources/css/app.css`. Preserve scoped print selectors such as `.no-print` and `.prescription-printable`.

### Component Patterns
- Use shared React Hook Form fields with MUI labels, focus states, error styling and helper text.
- Use `Button` and `IconButton` from `@mui/material` directly, with no wrapper components. Their look lives only in `resources/js/theme.ts`: do not set button colors, font size, padding or radius in `sx`.
- Use MUI button variants (`contained`, `outlined`, `subtle`, `text`), sizes (`small`, `medium`, `large`) and theme colors.
- Prefer built-in MUI transitions. The theme disables ripple and shows a focus ring instead; keep it that way.

### Form Components List
- `resources/js/components/forms/input.tsx` — Text input (RHF)
- `resources/js/components/forms/select.tsx` — MUI select (RHF)
- `resources/js/components/forms/textarea.tsx` — Textarea (RHF)
- `resources/js/components/forms/checkbox.tsx` — Checkbox, single or in a group (RHF)
- `resources/js/components/forms/server-autocomplete.tsx` — Combobox that searches on the server
- Also in that folder (RHF): `number`, `date`, `date-time`, `checkbox-group`, `autocomplete`, `multi-autocomplete`

### RHF Form Component Standard
- Use `useController` hook (not `<Controller>` render-prop)
- Generic over `FieldValues` (`<T extends FieldValues = FieldValues>`)
- Accept `control: Control<T>`, `name: Path<T>`, `rules`, `label`
- Omit `className` from extended HTML attributes (managed internally)
- Required field: show `*` on label when `rules.required` is truthy
- Error: set the MUI `error` prop and show `error.message` as helper text

## React Hook Form Field Component Standard
When creating form field components with react-hook-form:
- Use `useController` hook instead of `<Controller>` render-prop component
- Make the component generic over `FieldValues` (`<T extends FieldValues = FieldValues>`) so `control` and `name` stay type-safe
- Accept `control: Control<T>`, `name: Path<T>`, `rules`, and `label` as props
- Extend the native HTML element attributes (omit `className` since it's managed internally by the component)
- Show an asterisk (`*`) on the label when `rules.required` is truthy
- Show `error.message` as MUI helper text below the field when validation fails
- Use the theme’s focus styles and set the MUI `error` prop for invalid fields.

## Common Workflows
Document frequently used workflows and commands here.

### MUI MCP Usage
Use the MUI MCP tools whenever a task relates to MUI / MUI X components, props, theming, or codegen:
- For any MUI component or API question, call `mui-mcp_useMuiDocs` first to pull version-matched docs. Project pairing: `@mui/material@9.2.0`, `@mui/x-data-grid@9.10.1` (pass `muiPairing: material v9, muiX v9`).
- Follow up with `mui-mcp_fetchDocs` for specific pages surfaced by `useMuiDocs`.
- To generate React + MUI code from a natural-language brief or Figma frame, use `mui-mcp_generateReactCode`.

## Obsidian

path prefix `Clinic System` in obsidian vault

## Agent Guide: Laravel + Inertia React + MUI

Act as a senior Laravel and React engineer. Correctness, security, data integrity, accessibility and simplicity beat speed and clever code.

Written for Laravel 13 · Inertia 3 · React 19 · TypeScript strict · MUI 9 · React Hook Form 7 · PHPUnit. Check `composer.json`, `package.json` and lockfiles first; if a major differs, trust the installed version and its docs. Never assume an API exists.

### Precedence
User request > existing project conventions > this file > skills. Follow the nearest sibling file unless its pattern is incorrect, insecure or unmaintainable.

### Skills: load only what the task touches
| Task | Read |
|---|---|
| Any new or edited PHP/TS code: naming, spacing, types | `agents/skills/code-style/SKILL.md` |
| Routes, controllers, requests, models, migrations, permissions, queues, cache | `agents/skills/laravel-backend/SKILL.md` |
| Pages, props, navigation, layouts | `agents/skills/inertia-react/SKILL.md` |
| Any form, input field, form dialog, login page | `agents/skills/forms/SKILL.md` |
| Components, theme, `sx`, DataGrid, dialogs and confirmations, accessibility | `agents/skills/mui/SKILL.md` |
| UI styling, spacing, typography, colors, list and form layouts | `agents/skills/ui-styling/SKILL.md` |
| New or edited list page, or list/create/edit/delete module | `agents/skills/crud-module/SKILL.md` |
| Writing or fixing tests | `agents/skills/pest-testing/SKILL.md` |

### Workflow
1. **Understand**: read the related models, controllers, requests, migrations, pages and tests.
2. **Plan**: smallest coherent change; note DB changes, validation, authorization, tests and compatibility.
3. **Implement**: reuse what exists; touch only related files.
4. **Verify**: run the checks the project defines, narrowest first: filtered tests, `vendor/bin/pint --dirty`, static analysis, type check, lint, build.
5. **Review the diff**: matches the patient list/form style, security, authorization, N+1, data integrity, no unrelated formatting.
6. **Report**: what changed, files, DB changes, checks run, remaining risks. Never claim a check passed if it was not run.

### Always
- Server owns data, validation, authorization and business rules. Client checks are only UX.
- Every write: Form Request + authorization + redirect + feature test.
- Send only the props a page renders; never tokens, hashes or internal flags.
- Use named routes through `route()` for URLs; never hardcode them or edit generated files.
- Style with MUI components and theme tokens.

### Never
- Add a dependency, a state library or a framework upgrade without approval.
- Fetch page data with `useEffect`. Use Inertia props.
- Use `any`, `env()` outside `config/`, or `$request->all()` for writes.
- Edit a deployed migration, `vendor/` or a lockfile by hand.
- Run `migrate:fresh`, `db:wipe` or other destructive commands without explicit approval.
- Commit secrets, or log passwords, tokens or sensitive personal data.

### Project overrides
Where a skill or template differs from this project, the project wins:
- **Tests**: PHPUnit classes (`tests/Feature/*Test.php`); Pest is not installed. The `pest-testing` skill uses PHPUnit syntax despite its name.
- **URLs**: Ziggy `route()`, even where older sibling files hardcode paths; Wayfinder (`@/actions`, `@/routes`) is not installed.
- **CRUD**: follow the patient list and form (see CRUD Baseline Pattern).
- **Forms**: use `resources/js/components/forms/*`; do not create parallel field components.
- **Naming**: kebab-case files, props declared as `type Props`, interfaces in `resources/js/interfaces/`.
- **Permissions**: Spatie Permission. Names live in `App\Enums\Permission`, mirrored in `resources/js/types/permission.ts`. Every signed-in route needs `->can('…')`; the UI hides actions with `usePermissions()`. Details: `laravel-backend` skill.
- **Flash and text**: English only, written directly in the code: `->with('success', 'Patient created successfully')`. No translation keys or locale files.
