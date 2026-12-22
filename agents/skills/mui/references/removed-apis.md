# MUI: removed APIs → v9

| Component | Removed | Use |
|---|---|---|
| Box, Stack, Grid, Typography, Link | system props (`mt`, `alignItems`, `fontWeight`) | `sx` |
| Grid | `item`, `xs={6}`, `GridLegacy` | `size={{ xs: 6 }}` |
| Grid | `direction="column"` | `Stack` |
| TextField | `InputProps` | `slotProps.input` |
| TextField | `inputProps` | `slotProps.htmlInput` |
| TextField | `InputLabelProps`, `SelectProps`, `FormHelperTextProps` | `slotProps.inputLabel`, `.select`, `.formHelperText` |
| Checkbox, Radio, Switch | `inputProps`, `inputRef` | `slotProps.input` |
| Autocomplete | `renderTags`, `getTagProps` | `renderValue`, `getItemProps` |
| Autocomplete | `ChipProps`, `PaperComponent`, `ListboxComponent` | `slotProps.chip`, `slots.paper`, `slots.listbox` |
| Menu | `MenuListProps`, `PaperProps` | `slotProps.list`, `slotProps.paper` |
| Dialog, Drawer, Popover | `PaperProps`, `TransitionComponent` | `slotProps.paper`, `slots.transition` |
| Dialog, Modal | `disableEscapeKeyDown` | check `reason === 'escapeKeyDown'` in `onClose` |
| ListItemText | `primaryTypographyProps` | `slotProps.primary` |
| CardHeader | `titleTypographyProps` | `slotProps.title` |
| Avatar | `imgProps` | `slotProps.img` |
| Tooltip, Badge, Alert | `components`, `componentsProps` | `slots`, `slotProps` |
| Divider | `light` | `sx={{ opacity: 0.6 }}` |
| Icons | some `XOutline` | `XOutlined` |
| Theme | `CssVarsProvider` | `ThemeProvider` + `cssVariables` |

Also changed: `nativeButton={false}` is needed when a button renders a non-button through a custom `component`. Slider uses `onPointerDown`.

Codemods (commit first, review the diff):
```bash
npx @mui/codemod@latest v9.0.0/system-props resources/js
npx @mui/codemod@latest deprecations/all resources/js
```
Docs: https://mui.com/material-ui/migration/upgrade-to-v9/
