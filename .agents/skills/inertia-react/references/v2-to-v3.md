# Inertia v2 → v3

Requires PHP 8.2+, Laravel 11+, React 19+. Packages are ESM only.

| v2 | v3 |
|---|---|
| `Inertia::lazy()` | `Inertia::optional()` |
| `router.cancel()` | `router.cancelAll()` |
| event `invalid` / `exception` | `httpException` / `networkError` |
| `hideProgress()` / `revealProgress()` | `progress.hide()` / `progress.reveal()` |
| bundled axios | built-in client; use `useHttp`, or install axios yourself |
| `Page.layout = ArrowLayout` | `Page.layout = [ArrowLayout]` |
| `<title inertia>` | `<title data-inertia>` |
| `future: {...}` in `createInertiaApp` | delete it; always on |
| `<Deferred>` shows fallback on reload | keeps content; use the `reloading` render prop |
| `testing.page_paths` config | `pages.paths` |

After upgrading:
```bash
php artisan vendor:publish --provider="Inertia\\ServiceProvider" --force
php artisan view:clear
```
`--force` overwrites the published Inertia config: save local changes first.

## New in v3
- `@inertiajs/vite` plugin: resolves pages and runs SSR during dev.
- `useHttp<Form, Response>(data)`: `useForm`-like, returns a promise, no page visit.
- Optimistic visits, rolled back on failure:
  `router.patch(url, {}, { optimistic: (props) => ({ ...changed props }) })`. Only for low-risk toggles.
- `setLayoutProps({...})` for dynamic layout props.
- `Inertia::flash()`; not kept in history, so toasts do not reappear on Back.

Docs: https://inertiajs.com/docs/v3/getting-started/upgrade-guide
