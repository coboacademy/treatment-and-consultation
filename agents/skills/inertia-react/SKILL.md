---
name: inertia-react
description: Inertia v3 with React and TypeScript - pages, props, shared data, navigation, partial reloads, deferred props, layouts, flash and Wayfinder URLs. Use when editing resources/js pages, layouts or hooks, or a controller's Inertia::render call.
---
# Inertia 3 + React

Upgrading v2 code, or an API seems missing? Read `references/v2-to-v3.md`.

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
return Inertia::render('Projects/Index', [
    'projects' => Project::query()->paginate(20)->through(fn (Project $p) => $p->only('id', 'name')),
    'stats' => Inertia::defer(fn () => $this->stats()),    // slow: loads after first paint
    'logs' => Inertia::optional(fn () => $this->logs()),   // only when requested
    'countries' => Inertia::once(fn () => Country::all(['id', 'name'])), // remembered by client
]);
```
- `merge` appends on partial reload; `scroll` pairs with `<InfiniteScroll>`; `always` ignores `only`.
- Wrap costly props in closures so partial reloads can skip them.
- Shared props (`HandleInertiaRequests::share`) go to every page: keep them tiny and lazy. Share explicit user fields with `only(...)`.

## URLs: Wayfinder
```tsx
import { update } from '@/actions/App/Http/Controllers/ProjectController';
import { dashboard } from '@/routes';
update(project.id);      // { url, method }: for submit(), <Link href>, <Form action>
update.url(project.id);  // string: for router.*
```
Regenerate after route changes if Vite is not running: `php artisan wayfinder:generate` (match flags in the Vite config, e.g. `--with-form`). Project uses Ziggy instead? Use `route()`.

## Forms
Data entry uses React Hook Form: read the `forms` skill. Use Inertia `<Form>` only when no field needs validation:
```tsx
<Form action={index()} options={{ preserveState: true, replace: true }}>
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
- Prefer the default `layout` resolver in `createInertiaApp`; do not wrap page JSX in a layout, it remounts on each visit.
- Per page: `Page.layout = { breadcrumbs: [...] }` passes props to the default layout. For an arrow-function layout use `Page.layout = [Layout]`.
- Every page sets `<Head title="..." />`.
- Flash: follow the project's convention. v3 server: `Inertia::flash('toast', ['type' => 'success', 'message' => ...])`. Client: `usePage().flash`, shown by one global toast component.

## English only strings
- This project uses English only. Do not add translation keys, locale files, `text()` calls, or `t()` calls.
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
Declare shared props once in `types/global.d.ts`:
```ts
declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: { name: string; auth: Auth };
        flashDataType: { toast?: { type: 'success' | 'error'; message: string } };
    }
}
```
The file needs a top-level import or export. Page props: `({ projects }: ProjectIndexProps)` or `usePage<ProjectIndexProps>().props`.

## SSR
Keep `window`, `localStorage`, `Date.now()` and random values out of render.
