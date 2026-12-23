---
name: mui
description: MUI v9 usage - imports, sx and styled, theme tokens, layout, dialogs, Inertia links, DataGrid with server pagination and accessibility. Use when building or styling any React UI in this project.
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

## Theme
- `resources/js/theme.ts` owns colors, typography, radii and component defaults, styled after Bootstrap 5.3, with Bootstrap 6 buttons and tabs. Hex values live only there.
- Button variants: `contained` (solid), `outlined`, `subtle` (tinted fill) and `text`. `color="secondary"` is a light gray button with dark text.
- The app is light only: no color schemes, CSS variables or dark mode toggle. Do not add `applyStyles('dark')` or `theme.vars`.
- Already handled by the theme, so do not repeat in `sx`: button padding and radius, no ripple, focus rings, `small` text fields, label above the field, outlined cards, DataGrid row height and stripes, Tabs look.
- `CssBaseline` is mounted once in `app.tsx`. Custom tokens: augment the theme types in `@mui/material/styles`.

## Links with Inertia
Inertia's `component` prop clashes with MUI's types, so cast `Link` as the existing pages do:
```tsx
<Button component={Link as React.ElementType} href={route('dashboard')}>
  Home
</Button>
```

## Forms
Use the shared fields from the `forms` skill; do not repeat `Controller` + `TextField` in pages. Set `autoComplete` and the right `type`; submit with `<Button type="submit" disabled={isProcessing}>`.

## Dialogs
- Open forms with `openModal` and confirmations with `openAlert` from `useModal()`; `openModal` already provides the title and close button, so the form renders only its content and actions. The rules below are for a dialog that cannot use it.
- `<Dialog>` with `DialogTitle`, `DialogContent`, `DialogActions`. Link the title through `aria-labelledby`.
- Block accidental close with the `reason` argument: `onClose={(_, reason) => reason !== 'backdropClick' && onClose()}`.
- Leave `DialogActions` at MUI's default spacing and layout; button order, colors and the divider are in `references/dialogs.md`.
- Before adding a confirmation, or choosing between a dialog, toast and page, read `references/dialogs.md`: when to confirm, which variant, and how to word it.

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
4. Success: flash from the server, shown by `ToastProvider`. Use `useToast()` only for results without a redirect.

## Performance
Lazy-load heavy widgets, paginate on the server, virtualize only very long lists. Measure first.
