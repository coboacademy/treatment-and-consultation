---
name: crud-module
description: Structure and steps for list pages and CRUD modules, based on the patient list and form. Use when adding or editing a list page, or a list/create/edit/delete module (migration, model, requests, controller, routes, page, form, tests).
---
# CRUD module

The patient module is the template. Read these files first and match them; there are no separate templates to fill in. For a small module (a few fields, `sm` modal), `categories/`, `units/`, `medicine-instructions/` and `routes/` already follow it: copy `categories/` end to end.

| Building | Read |
|---|---|
| List page | `resources/js/pages/patients/index.tsx` |
| Create/edit form | `resources/js/pages/categories/partials/create-or-edit.tsx` (small) or `resources/js/pages/patients/partials/create-or-edit.tsx` (large), and the `forms` skill |
| Interfaces | `resources/js/interfaces/patient.ts` |
| Controller | `app/Http/Controllers/CategoryController.php` |
| Form Requests | `app/Http/Requests/StoreCategoryRequest.php`, `UpdateCategoryRequest.php` (unique name) |
| Test | `tests/Feature/MedicineSettingsTest.php`; add a similar small module to its `modules()` provider |

## Steps
1. Migration, model, and a factory if tests or seeders use one. Add `HasFactory` only when the factory exists.
2. `Store<Model>Request` and `Update<Model>Request`.
3. Controller and named routes inside the `auth` group: `index`, `store`, `update`, `destroy`. Forms open in a modal, so no `create` or `edit` route.
4. Feature test; run it.
5. `I<Model>` and `I<Model>FormData` in `resources/js/interfaces/<model>.ts`, exported from `interfaces/index.ts`.
6. `resources/js/pages/<module>/index.tsx`, then `partials/create-or-edit.tsx`.
7. Sidebar link in `resources/js/config/navigation.ts`, following the existing entries.

Skip steps the task does not need. For backend rules (authorization, queries, migrations) read the `laravel-backend` skill.

## List page, top to bottom
1. `type Props = { patients: IPagination<IPatient>; search: string | null }`, read from the component arguments, not `usePage`.
2. Module-level helpers for display values: `getKhmerName(patient)`, `renderOptionalText` (shows an em dash for `null`).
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

5. `handleDelete(model)` opens `openAlert` with `variant: 'danger'`, a title that names the record (`Delete ${getKhmerName(patient)}?`) and a verb + noun button (`Delete patient`); wording rules are in `agents/skills/mui/references/dialogs.md`; `onConfirm` calls `router.delete(route(...))`.
6. `columns: GridColDef<IPatient>[]`. `valueGetter` for text, `renderCell` for JSX, and `getActions: ({ row }) => [...]` with a stable `key` and a `label` that names the record.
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
- [ ] Reads like the patient files: same order, naming and spacing.
- [ ] No duplicated create/edit code, hardcoded URLs, `as` casts on rows, `{'static text'}` or icon aliases.
- [ ] `npx prettier --check`, `npx eslint` on the changed files, `npx tsc --noEmit`, and the module's test. Report failures that were there before separately.
