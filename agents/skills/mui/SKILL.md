---
name: mui
description: MUI v9 usage - imports, sx and styled, theme tokens, dark mode, layout, dialogs, Inertia links, DataGrid with server pagination and accessibility. Use when building or styling any React UI in this project.
---
# MUI 9

Check the installed major first. Type error on a prop, or old MUI code? Read `references/removed-apis.md`: much v5-v7 syntax is gone. On v5, `Grid` still uses `item xs={12}`; never mix both Grid APIs.

## Imports
```tsx
import { Box, Button, Typography } from '@mui/material';
import { Add, Delete, Edit } from '@mui/icons-material'; // real names, no aliases
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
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
<Button component={RouterLink} href={route('dashboard')}>Home</Button>
```

## Forms
Use the shared fields from the `forms` skill; do not repeat `Controller` + `TextField` in pages. Set `autoComplete` and the right `type`; submit with `<Button type="submit" disabled={isProcessing}>`.

## Dialogs
- Open forms with `openModal` and confirmations with `openAlert` from `useModal()`; `openModal` already provides the title and close button, so the form renders only its content and actions. The rules below are for a dialog that cannot use it.
- `<Dialog>` with `DialogTitle`, `DialogContent`, `DialogActions`. Link the title through `aria-labelledby`.
- Block accidental close with the `reason` argument: `onClose={(_, reason) => reason !== 'backdropClick' && onClose()}`.
- Confirm destructive actions; name the item and the verb ("Delete Apollo?" / "Delete").

## DataGrid with a Laravel paginator
Copy the grid from `resources/js/pages/patients/index.tsx`. It uses `usePagination` for page changes and `useDebouncedSearch` for search; do not write `router.get` calls for these in the page.
- Without server support, disable sort and filter: they only see the current page. Otherwise set `sortingMode="server"` / `filterMode="server"` and allowlist on the server.
- Type columns: `GridColDef<IPatient>[]`. `valueGetter` for computed text, `renderCell` for JSX. Share a repeated `renderCell` as a module-level helper (`renderOptionalText`).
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
