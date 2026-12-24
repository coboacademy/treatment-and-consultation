---
name: inertia-react
description: Inertia v3 with React and TypeScript - pages, props, shared data, navigation, partial reloads, deferred props, layouts, flash and Ziggy URLs. Use when editing resources/js pages, layouts or hooks, or a controller's Inertia::render call.
---
# Inertia 3 + React

Upgrading v2 code, or an API seems missing? Read `references/v2-to-v3.md`.

## Frontend layout (`resources/js`, alias `@/`)
| Folder | Holds |
|---|---|
| `hooks/` | shared hooks: `use-debounced-search`, `use-pagination`, `use-date-field`, `use-permissions` |
| `components/ui/` | generic building blocks with no app knowledge: `modal/`, `toast/`, `table/`. Its `input`, `select`, `textarea`, `checkbox` and `autocomplete` are unused leftovers: use `components/forms/` |
| `components/common/` | shared app components: `search-bar.tsx`, `reason-form.tsx`, `no-print.tsx`, `icons/` |
| `components/appointments/` | appointment form and grid, shared by the appointment list and the patient page |
| `components/forms/` | React Hook Form fields (see `forms` skill) |
| `utils/` | `format.ts`, `helpers.ts`, `constants.ts`, `server-errors.ts` |
| `layouts/` | `app-layout.tsx`, `guest-layout.tsx` (all `auth/` pages), `sidebar.tsx` |
| `pages/<module>/` | `index.tsx`, `show.tsx`; module-only parts in `partials/` |
| `types/` | auth/shared Inertia props, `form.ts`, `permission.ts`, `.d.ts` declarations |
| `interfaces/` | one file per model, re-exported by `index.ts` |
| `config/` | `app.ts`, `appointments.ts` (type options), `navigation.ts`, `status-badges.ts` |

- `app.tsx` boots Inertia and assigns layouts; `theme.ts` owns the theme; `resources/css/app.css` owns global/keyframe/print CSS.
- `Inertia::render('auth/verify-email')` must match the page path exactly.
- A denied page visit shows `pages/errors/forbidden.tsx`, rendered from `bootstrap/app.php`; pages do not handle 403 themselves.
- Code used by one module stays in that module's `partials/`; move it to a shared folder when a second module needs it.
- File and folder names are kebab-case; naming and TSX file order are in `code-style`.

## Patient page
`resources/js/pages/patients/show.tsx` shows sections (`?section=`), and Visit History shows tabs for the selected visit (`?visit=`, `?tab=`). To add one:
1. Section: add it to `PATIENT_SECTIONS` in `show.tsx`, and to the `PatientSection` type and `switch` in `partials/patient-section-content.tsx`. Visit tab: add it to the tab list and `switch` in `partials/tabs/visit-history/partials/visit-tabs.tsx`; `requiresIpd` hides it for other visits.
2. Give it a `permission`. In `PatientController::show`, add its data as an `Inertia::defer` prop only when the user has that permission, and wrap the content in `<Deferred fallback={<TabLoading />}>`.
3. A paginated tab reads its page through `getTabPage()`, because all tabs share `?page=`. Change the view with `changePatientView()` from `partials/patient-navigation.ts`, which clears `page` and `search`.
4. Cover the new prop in `tests/Feature/PageDataPermissionTest.php`.

## Pick the tool
| Need | Use |
|---|---|
| Page data | controller props |
| Internal link | `<Link>`; MUI: see the `mui` skill |
| Form where users enter or edit data | React Hook Form: see the `forms` skill |
| Form without validated fields | `<Form>` |
| Action without a form | `router.patch/delete` |
| JSON without navigation (autocomplete) | `useHttp` |
| Filters, search, page number | URL query via `router.get`, not local state |
| Refresh some props | `router.reload({ only: ['stats'] })` |
| Polling / prefetch | `usePoll` / `<Link prefetch>` |

## Props (server)
```php
return Inertia::render('projects/index', [
    'projects' => Project::query()->paginate(20)->through(fn (Project $p) => $p->only('id', 'name')),
    'stats' => Inertia::defer(fn () => $this->stats()),
    'logs' => Inertia::optional(fn () => $this->logs()),
    'countries' => Inertia::once(fn () => Country::all(['id', 'name'])),
]);
```
- `defer` loads slow props after first paint; `optional` loads only when requested; `once` is remembered by the client.
- `merge` appends on partial reload; `scroll` pairs with `<InfiniteScroll>`; `always` ignores `only`.
- Wrap costly props in closures so partial reloads can skip them.
- Shared props (`HandleInertiaRequests::share`) go to every page: keep them tiny and lazy. Share explicit user fields with `only(...)`.

## URLs: Ziggy
Use `route('patients.index')` and `route('patients.update', patient.id)`, never a hardcoded path. A URL used more than once gets a name: `const indexUrl = route('patients.index')`. Wayfinder is not installed.

## Forms
Data entry uses React Hook Form: read the `forms` skill. Use Inertia `<Form>` only when no field needs validation:
```tsx
<Form action={route('patients.index')} options={{ preserveState: true, replace: true }}>
  <TextField name="search" type="search" label="Search" defaultValue={search ?? ''} />
</Form>
```
`<Form>` reads fields by `name`; an unchecked box is absent, so use `$request->boolean()`.

## Gotchas
- `router.post/put/patch(url, data, options)`: options are the THIRD argument. With no data pass `{}`; `router.patch(url, { preserveScroll: true })` sends it as data.
- `router.delete(url, options)` and `router.reload(options)` take no data argument.
- Search/filter visits: `{ preserveState: true, replace: true }` and reset `page`. Debounce about 300 ms and clear the timer on cleanup.
- Writes must redirect (`to_route`, `back`), not return JSON or a view.
- External or non-Inertia targets: `Inertia::location($url)`; plain `<a>` for downloads.

## Layouts, title, flash
- `resources/js/app.tsx` assigns the layout: `GuestLayout` for `auth/` pages, `AppLayout` for the rest. Do not wrap page JSX in a layout; it remounts on each visit.
- To override it for one page: `Page.layout = (page: ReactNode) => <OtherLayout>{page}</OtherLayout>`.
- Every page sets `<Head title="..." />`.
- Flash: `->with('success', 'Patient created successfully')` or `->with('error', ...)`. `ToastProvider` shows it; it does not read `Inertia::flash()`, and pages must not show their own success toast.

## English only strings
- This project uses English only. Do not add translation keys, locale files or translation helpers.
- Put English labels directly in data such as tab definitions, then render the label as-is (for example, `label: 'Consultation'` and `label={label}`).
- In JSX, write visible text as plain JSX text (`Start New Visit`) or use a plain string for props (`title="Patient Detail"`, `label="Visit History"`). Do not wrap static strings in braces.
- Do not use `{' '}` or `&nbsp;` to add spacing in JSX. Use flexbox `gap` or margins when separate elements need spacing; keep regular spaces inside text.
- For dynamic English text, use a template literal or interpolate into the string directly (for example, `` `Started for ${patient.name}` ``).

## Deferred
```tsx
<Deferred data="stats" fallback={<Skeleton variant="rounded" height={120} />}>
    <Stats />
</Deferred>
```
Type deferred and optional props as optional (`stats?: Stats`). Give failures a retry: `rescue` on both `Inertia::defer(..., rescue: true)` and `<Deferred>`.

## Types
Shared props are declared once as `SharedProps` in `resources/js/types/index.ts` and attached to Inertia in `types/global.d.ts` and `types/inertia.d.ts`. When `HandleInertiaRequests::share` changes, update `SharedProps`.

Page props: `type Props = {...}` and `({ patients, search }: Props)`. `usePage` is for shared props.

## SSR
Keep `window`, `localStorage`, `Date.now()` and random values out of render.
