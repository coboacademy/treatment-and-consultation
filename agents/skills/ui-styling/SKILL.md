---
name: ui-styling
description: Apply project-specific UI styling conventions
  when creating or modifying user interfaces, including
  spacing, typography, colors, and layout.
---

# UI Styling

## Source of Truth

Before styling a CRUD page, read both patient references. Follow their current layout if these notes drift:

- `resources/js/pages/patients/index.tsx` — list, toolbar, grid and row actions.
- `resources/js/pages/patients/partials/create-or-edit.tsx` — form sections, fields and footer.

Use `resources/js/theme.ts` for tokens and component defaults. Prefer MUI props, then `sx` for local layout. Leave button padding, radius, field styling and grid row styling to the theme.

## List pages

- Page `Box`: `sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}`.
- Header `Box`: `display: 'flex'`, `alignItems: 'center'`, `justifyContent: 'space-between'`. Place the `h5` title on the left and controls on the right.
- Controls `Box`: `display: 'flex'`, `alignItems: 'center'`, `justifyContent: 'center'`, `gap: 2`.
- Place `SearchBar` first with `sx={{ width: 350 }}` and placeholder `Search <plural resource>`. Follow with a `contained` **New <Resource>** button with an `Add` start icon (`fontSize: 16`).
- Wrap `DataGrid` in a `Box` with `sx={{ flex: 1, mt: 3, minHeight: 0 }}`. Set `sx={{ height: '100%' }}` on the grid so it fills the remaining space.
- Use `flex: 1` and a content-appropriate `minWidth` for data columns. Render missing optional text as an em dash in `Typography component="span" color="text.disabled"`.
- For three actions, use `width: 150`. Show inline `GridActionsCellItem` icons in order: `Visibility` (`text.secondary`), `Edit` (`info.main`), `Delete` (`error.main`). Use `showInMenu={false}` and labels that name the record.

## Create and edit dialogs

- Use the shared modal with `preventClickAway: true`. For a two-column form like Patient, use `maxWidth: '4xl'`. Title it `New <Resource>` or `Edit <record name>`.
- Put fields in `<DialogContent dividers>`. Use `Typography variant="h6"` with `sx={{ mb: 3 }}` for the first section heading and `sx={{ my: 3 }}` for subsequent headings.
- Give each section its own `<Grid container spacing={3}>`. Use `<Grid size={{ md: 6 }}>` for paired fields and `<Grid size={{ md: 12 }}>` for full-width fields. Use shared fields from `resources/js/components/forms/`.
- Place `DialogActions` after `DialogContent` with default spacing. Put **Cancel** (`outlined`, `color="secondary"`) first, then **Save** for edits or **Create** for new records (`contained`, `Save` start icon with `fontSize: 16`). Disable the primary action while processing.

## Other spacing defaults

- Card content padding: `p: 2`.
- Inline elements outside the list toolbar: `gap: 1`.

## Typography

- Page title: h5
- Section title: h6
- Card title: subtitle1
- Body text: body1
- Secondary text: body2
- Supporting text: caption

## Colors

- Primary text: text.primary
- Secondary text: text.secondary
- Page background: background.default
- Surface background: background.paper
- Borders: divider

## Rules

- Use theme tokens instead of raw CSS values.
- Follow existing component styling patterns.
- Do not modify the theme unless explicitly required.
- Make routine styling decisions autonomously.
