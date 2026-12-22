---
name: mui
description: MUI v9 usage - imports, sx and styled, theme tokens, dark mode, layout, dialogs, Inertia links, DataGrid with server pagination and accessibility. Use when building or styling any React UI in this project.
---
# MUI 9

Check the installed major first. Type error on a prop, or old MUI code? Read `references/removed-apis.md`: much v5-v7 syntax is gone. On v5, `Grid` still uses `item xs={12}`; never mix both Grid APIs.

## Imports
```tsx
import Button from '@mui/material/Button';      // path import by default
import Add from '@mui/icons-material/Add';      // barrel icon imports slow dev badly
import { DataGrid, type GridColDef } from '@mui/x-data-grid'; // X packages: named
```

## Styling: first that fits
1. Component prop (`variant`, `color`, `size`, `spacing`).
2. `sx` for one-off styles.
3. Theme `components.MuiX` (`defaultProps`, `styleOverrides`, `variants`) for app-wide rules.
4. `styled()` for a reused styled element.

- Use tokens: `color: 'text.secondary'`, `bgcolor: 'background.paper'`, `borderColor: 'divider'`, `p: 2`, `borderRadius: 1`.
- Style props go in `sx`: `<Stack sx={{ alignItems: 'center' }}>`, never `<Box mt={2}>`.
- Responsive: `sx={{ p: { xs: 2, md: 3 } }}`, not `useMediaQuery`, unless the rendered tree differs.
- Inner parts: `slotProps={{ htmlInput: { maxLength: 80 } }}`; swap with `slots`.
- Use MUI theme tokens and `sx` for component styles. Keep global styles, keyframes and print rules in `resources/css/app.css`.

## Layout
- `Stack` for one direction, `Grid` for 2D, `Box` for the rest.
- `<Grid container spacing={2}><Grid size={{ xs: 12, md: 6 }}>`. No `item`, no `xs={12}`.
- Avoid deep `Box` nesting; extract a component. Spacing in theme units (`p: 2`), not pixels.
- Long text in flex rows needs `minWidth: 0` on the child plus `noWrap`.

## Theme and dark mode
```ts
createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: { light: { palette: {} }, dark: { palette: {} } },
});
```
- One theme file owns colors, typography, spacing, radii, breakpoints and component defaults. Hex values live only there.
- `CssBaseline` once at the app root. Custom tokens: augment `Theme` and `ThemeOptions` in `@mui/material/styles`.
- In styles: `theme.vars.palette.*` and `theme.applyStyles('dark', {...})`. Never branch on `theme.palette.mode`; it flickers.
- Toggle with `useColorScheme()`; `mode` is `undefined` on first render.

## Links with Inertia
Inertia's `component` prop clashes with MUI's, so wrap once:
```tsx
type Props = Omit<InertiaLinkProps, 'component'> & { ref?: Ref<HTMLAnchorElement> };
export function RouterLink(props: Props) {
    return <Link {...props} />;
}
```
```tsx
<Button component={RouterLink} href={dashboard.url()}>Home</Button>
```
MUI types `href` as a string, so pass `.url()`, not the Wayfinder object.

## Forms
Use the shared fields from the `forms` skill; do not repeat `Controller` + `TextField` in pages. Set `autoComplete` and the right `type`; submit with `<Button type="submit" loading={isProcessing}>`.

## Dialogs
- `<Dialog>` with `DialogTitle`, `DialogContent`, `DialogActions`. Link the title through `aria-labelledby`.
- Block accidental close with the `reason` argument: `onClose={(_, reason) => reason !== 'backdropClick' && onClose()}`.
- Confirm destructive actions; name the item and the verb ("Delete Apollo?" / "Delete").

## DataGrid with a Laravel paginator
```tsx
<DataGrid
    rows={projects.data}
    columns={columns}
    rowCount={projects.total}
    paginationMode="server"
    paginationModel={{ page: projects.current_page - 1, pageSize: projects.per_page }} // 0-based
    onPaginationModelChange={({ page }) =>
        router.get(index.url(), { search, page: page + 1 }, { preserveState: true, replace: true })
    }
    pageSizeOptions={[projects.per_page]}
    disableColumnSorting
    disableColumnFilter
    disableRowSelectionOnClick
/>
```
- Without server support, disable sort and filter: they only see the current page. Otherwise set `sortingMode="server"` / `filterMode="server"` and allowlist on the server.
- Type columns: `GridColDef<Project>[]`. `valueFormatter` for text, `renderCell` for JSX.
- Give the parent a height, or let rows size it. Use `Table` for small static data.

## Accessibility
- `IconButton` needs `aria-label`. Never convey status by color alone.
- Keep focus outlines. Correct heading level with `component`: `<Typography variant="h5" component="h1">`.
- Visible labels on inputs; a placeholder is not a label. Keep keyboard navigation and contrast.

## Every data screen handles
1. Loading: `Skeleton` for content, `loading` for actions.
2. Empty: message plus the next action.
3. Error: `Alert` with retry or recovery.
4. Success: one `Snackbar` + `Alert`, not a stack of them.

## Performance
Lazy-load heavy widgets, paginate on the server, virtualize only very long lists. Measure first.
