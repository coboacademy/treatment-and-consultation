---
name: crud-module
description: Structure and steps for list pages and CRUD modules, based on the patient list and form. Use when adding or editing a list page, or a list/create/edit/delete module (migration, model, requests, controller, routes, page, form, tests).
---
# CRUD module

The patient module is the template. Read these files first and match them; there are no separate templates to fill in. For a small module (a few fields, `sm` modal), `units/`, `medicine-instructions/` and `routes/` already follow it: copy `units/` end to end.

| Building | Read |
|---|---|
| List page | `resources/js/pages/patients/index.tsx` |
| Create/edit form | `resources/js/pages/units/partials/create-or-edit.tsx` (small) or `resources/js/pages/patients/partials/create-or-edit.tsx` (large), and the `forms` skill |
| Interfaces | `resources/js/interfaces/patient.ts` |
| Controller | `app/Http/Controllers/UnitController.php` |
| Form Requests | `app/Http/Requests/StoreUnitRequest.php`, `UpdateUnitRequest.php` (unique name) |
| Test | `tests/Feature/MedicineSettingsTest.php`; add a similar small module to its `modules()` provider |

For a form with nested lists, also read the vaccine module: `resources/js/pages/vaccines/`, `VaccineController.php`, `app/Models/Vaccine.php`, `tests/Feature/VaccineTest.php`.

## Consistency with Patient
Any module you build or are asked to align must match the patient module as a whole, not only its page styling. Compare each area before finishing:

- **Architecture**: the same layers and files, with nothing extra: named routes, controller, Form Requests, model, interfaces, `index.tsx`, `partials/`.
- **Code structure and naming**: the same order inside each file and the same names with the model swapped (`openPatientForm` becomes `openVaccineForm`).
- **Components**: the same shared components, hooks and form fields. Do not write a module-only version of one that exists.
- **Business logic**: validation in Form Requests, persistence rules in the model, controllers thin. Saving nested rows is a model method called inside `DB::transaction`, as in `Vaccine::syncAgeRules()`.
- **UI/UX**: the same search, pagination, modal, delete alert, empty values and success messages.
- **Tests**: a feature test covers the module's writes.

Differ only where the module's data requires it, and say so in the report. Where Patient itself breaks a rule in these skills, follow the skill. Work on one module at a time; do not restyle modules the task does not touch.

## Steps
1. Migration, model, and a factory if tests or seeders use one. Add `HasFactory` only when the factory exists.
2. `Store<Model>Request` and `Update<Model>Request`.
3. Permissions (`view_`, `create_`, `update_`, `delete_`), then the controller and named routes inside the `auth` group, each with its permission: `index`, `store`, `update`, `destroy`. Forms open in a modal, so no `create` or `edit` route. The exception is a form with many line items, which gets its own page: `resources/js/pages/purchases/create.tsx`.
4. Feature test; run it.
5. `I<Model>` and `I<Model>FormData` in `resources/js/interfaces/<model>.ts`, exported from `interfaces/index.ts`.
6. `resources/js/pages/<module>/index.tsx`, then `partials/create-or-edit.tsx`.
7. Sidebar link with its `permission` in `resources/js/config/navigation.ts`, following the existing entries.

Skip steps the task does not need. For backend rules (authorization, queries, migrations) read the `laravel-backend` skill.

## List page, top to bottom
1. `type Props = { patients: IPagination<IPatient>; search: string | null }`, read from the component arguments, not `usePage`.
2. Display helpers: a shared one from `resources/js/utils/` when it exists (`getKhmerName`, `formatDob`), otherwise a module-level helper above the component. Missing optional values stay empty in the grid.
3. `const indexUrl = route('<module>.index')`, passed to both `useDebouncedSearch` and `usePagination`.
4. One `open<Model>Form(model?)`. The optional argument picks the title and is passed to the form:

```tsx
const openPatientForm = (patient?: IPatient) => {
  openModal({
    title: patient ? `Edit ${getKhmerName(patient)}` : 'New Patient',
    content: <PatientForm patient={patient} />,
    config: { preventClickAway: true, maxWidth: '4xl' },
  });
};
```

5. `handleDelete(model)` opens `openAlert` with `variant: 'danger'`, a title that names the record (`Delete ${getKhmerName(patient)}?`) and a verb + noun button (`Delete patient`); wording rules are in `.agents/skills/mui/references/dialogs.md`; `onConfirm` calls `router.delete(route(...))`.
6. `columns: GridColDef<IPatient>[]`. `valueGetter` for text, `renderCell` for JSX, and `getActions: ({ row }) => [...]` with a stable `key` and a `label` that names the record. Wrap the "New" button and each edit or delete action in `can('…')` from `usePermissions()`, and end the actions with `.filter((action) => action !== false)`.
7. Markup: `<Head>`, then the title row with `SearchBar` and the "New" button, then the `DataGrid` in a `flex: 1, minHeight: 0` box. `pageSizeOptions={[patients.per_page]}`, not a fixed number.

## Controller
- Declare return types: `Response` for `index`, `RedirectResponse` for writes.
- `index` returns the paginator with `->withQueryString()` plus `search`.
- Writes use `$request->validated()`, then redirect to the index route with `->with('success', '<Model> created successfully')`.

## Adapt
- Modal width follows the form: `sm` for a few fields, `4xl` for a two-column form like the patient form.
- A form that outgrows one file: split it by section into `partials/`, one component per section.
- Records that matter for audit: soft deletes, as patients do.

## Before finishing
- [ ] Every area in "Consistency with Patient" compared; reads like the patient files: same order, naming and spacing.
- [ ] No duplicated create/edit code, hardcoded URLs, `as` casts on rows, `{'static text'}` or icon aliases.
- [ ] Skills and `AGENTS.md` updated if a shared file, helper or pattern changed.
- [ ] `php artisan test tests/Feature/<Name>Test.php` (or `--filter=`), `vendor/bin/pint --dirty`, `npx tsc --noEmit`, `npm run lint`. Report failures that were there before separately.
