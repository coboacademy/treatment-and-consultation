---
name: mui
description: MUI v9 usage - imports, sx and styled, theme tokens, layout, page styling patterns, dialogs, Inertia links, DataGrid with server pagination and accessibility. Use when building or styling any React UI in this project.
---
# MUI 9

Check `package-lock.json` for the installed versions of `@mui/material` and `@mui/x-data-grid`. A type error on a prop, or old MUI code? Read `references/removed-apis.md`: much v5-v7 syntax is gone. On v5, `Grid` still uses `item xs={12}`; never mix both Grid APIs.

## Docs lookup
- If the `mui-mcp_*` tools are available, call `mui-mcp_useMuiDocs` first (`muiPairing: material v9, muiX v9`), then `mui-mcp_fetchDocs` for specific pages; `mui-mcp_generateReactCode` for codegen.
- If not available, read the installed types and source under `node_modules/@mui/material`, `node_modules/@mui/x-data-grid` and the `references/` files in this skill. Never guess props or assume an API exists.

## Imports
```tsx
import { Box, Button, Typography } from '@mui/material';
import { Add, Delete, Edit } from '@mui/icons-material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
```

## Styling: first that fits
1. Component prop (`variant`, `color`, `size`, `spacing`).
2. `sx` for one-off styles.
3. Theme `components.MuiX` (`defaultProps`, `styleOverrides`, `variants`) for app-wide rules.
4. `styled()` for a reused styled element.

- Use theme tokens: `color: 'text.secondary'`, `bgcolor: 'background.paper'`, `borderColor: 'divider'` (`'border.translucent'` to match a card's outer border), `p: 2`, `borderRadius: 1`. No raw hex values or pixel spacing.
- Style props go in `sx`: `<Stack sx={{ alignItems: 'center' }}>`, never `<Box mt={2}>`.
- Responsive: `sx={{ p: { xs: 2, md: 3 } }}`, not `useMediaQuery`, unless the rendered tree differs.
- Inner parts: `slotProps={{ htmlInput: { maxLength: 80 } }}`; swap with `slots`.
- Keep global styles, animation keyframes and print rules in `resources/css/app.css`; preserve scoped print selectors such as `.no-print`, `.prescription-printable` (one page) and `.invoice-printable` (flows over pages). Printouts share `print-heading.tsx` and `print-toolbar.tsx` in `resources/js/pages/patients/partials/`.

## Theme
- `resources/js/theme.ts` owns colors, typography, radii, spacing and component defaults, styled after Bootstrap 5.3, with Bootstrap 6 tabs. Hex values live only there.
- Use MUI components and `@mui/icons-material`; palette, spacing and typography come from `theme.ts`. Put shared component defaults and overrides in the theme. Do not modify the theme unless the task requires it.
- `Button` and `IconButton` are used directly from `@mui/material` with no wrapper components. Their look lives only in `theme.ts`: never set button colors, font size, padding or radius in `sx`.
- Button variants: `contained` (solid), `outlined`, `subtle` (tinted fill) and `text`; sizes `small`, `medium`, `large`; theme colors. `color="secondary"` is gray: white text when `contained`, gray text and border when `outlined`.
- Status labels and colors live in `resources/js/config/status-badges.ts` (`ORDER_STATUS`, `PAYMENT_STATUS`, ...). Add or reuse a status there; do not color a status chip in a page.
- The app is light only: no color schemes, CSS variables or dark mode toggle. Do not add `applyStyles('dark')` or `theme.vars`.
- Already handled by the theme, so do not repeat in `sx`: button padding and radius, no ripple, focus rings, `small` text fields, label above the field, outlined cards, DataGrid row height and stripes, Tabs look.
- `CssBaseline` is mounted once in `app.tsx` and supplies the default font stack, including Siemreap for Khmer. Custom tokens: augment the theme types in `@mui/material/styles`.
- Typography: page title `h5`, section title `h6`, card title `subtitle1`, body `body1`, secondary `body2`, supporting `caption`.
- Prefer built-in MUI transitions. Ripple stays disabled and the focus ring stays enabled.
- Card content padding `p: 2`; inline elements outside the list toolbar use `gap: 1`.

## Layout
- `Stack` for one direction, `Grid` for 2D, `Box` for the rest.
- `<Grid container spacing={2}><Grid size={{ xs: 12, md: 6 }}>`. No `item`, no `xs={12}`.
- Avoid deep `Box` nesting; extract a component. Spacing in theme units (`p: 2`), not pixels.
- Long text in flex rows needs `minWidth: 0` on the child plus `noWrap`.

## Page styling patterns
Patient pages are the source of truth; match their current layout if notes drift:
- `resources/js/pages/patients/index.tsx` — list, toolbar, grid, row actions.
- `resources/js/pages/patients/partials/create-or-edit.tsx` — form sections, fields, footer.

List pages:
- Page `Box`: `sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}`.
- Header `Box`: `display: 'flex'`, `alignItems: 'center'`, `justifyContent: 'space-between'`; `h5` title left, controls right.
- Controls `Box`: `display: 'flex'`, `alignItems: 'center'`, `justifyContent: 'center'`, `gap: 2`.
- `SearchBar` first (it sets its own 350px width, so pass no `width`) with placeholder `Search <plural resource>`; then a `contained` **New <Resource>** button with an `Add` start icon (`fontSize: 16`).
- Wrap `DataGrid` in a `Box` with `sx={{ flex: 1, mt: 3, minHeight: 0 }}`; grid `sx={{ height: '100%' }}`.
- Use `flex: 1` and a content-appropriate `minWidth` for data columns. Leave missing optional values empty, as the patient list does.
- For three actions use `width: 150`. Show `GridActionsCellItem` icons in order: `Visibility` (`text.secondary`), `Edit` (`info.main`), `Delete` (`error.main`), with `showInMenu={false}` and labels that name the record.

Create/edit dialogs:
- Shared modal with `preventClickAway: true`; width `sm` for a few fields, `4xl` for a two-column form. Title `New <Resource>` or `Edit <record name>`.
- Fields in `<DialogContent dividers>`; section headings `Typography variant="h6"` with `sx={{ mb: 3 }}` first and `sx={{ my: 3 }}` after. Each section its own `<Grid container spacing={3}>`; paired fields `size={{ md: 6 }}`, full width `size={{ md: 12 }}`; shared fields from `components/forms/`.
- `DialogActions` after `DialogContent`: Cancel (`outlined`, `color="secondary"`) first, then Save/Create (`contained`, `Save` start icon `fontSize: 16`), disabled while processing.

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
- Type columns: `GridColDef<IPatient>[]`. `valueGetter` for computed text, `renderCell` for JSX. Share a repeated `renderCell` as a module-level helper.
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
