import type {} from '@mui/x-data-grid/themeAugmentation';
import type {} from '@mui/x-date-pickers/themeAugmentation';
import {
  alpha,
  createTheme,
  responsiveFontSizes,
  type CSSObject,
  type Theme,
} from '@mui/material/styles';

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    subtle: true;
  }
}

// Bootstrap 5.3 design tokens; buttons and tabs follow Bootstrap 6
const blue = '#0d6efd';
const red = '#dc3545';
const bodyColor = '#212529';
const borderColor = '#dee2e6';
const tertiaryBg = '#f8f9fa';
const translucentBorder = '1px solid rgba(0, 0, 0, 0.175)';
const shadow = '0 0.5rem 1rem rgba(0, 0, 0, 0.15)';
const focusRing = (color: string) => `0 0 0 0.25rem ${alpha(color, 0.25)}`;

// `.text-bg-warning`
const yellow = '#ffc107';
const warningFill: CSSObject = { color: '#000', backgroundColor: yellow };

const radius = { sm: 4, base: 6, lg: 8, xl: 12 };

// Bootstrap 6 color scale: 100 is 80% white, 300 is 40% white, 600 is 16% black.
// Mixed in oklab because mixing with black or white in oklch shifts the hue.
const tint = (color: string, percent: number) =>
  `color-mix(in oklab, #fff ${percent}%, ${color})`;
const shade = (color: string, percent: number) =>
  `color-mix(in oklab, #000 ${percent}%, ${color})`;
const hoverShade = (color: string) =>
  `oklch(from ${color} calc(l * 0.95) calc(c * 1.1) h)`;
const activeShade = (color: string) =>
  `oklch(from ${color} calc(l * 0.9) calc(c * 1.15) h)`;

// Bootstrap 6 `.theme-*` color roles, read by the button variants below
const buttonColors = (
  base: string,
  roles: { bg?: string; contrast?: string; fg?: string } = {},
): CSSObject => ({
  '--btn-bg': roles.bg ?? base,
  '--btn-contrast': roles.contrast ?? '#fff',
  '--btn-fg': roles.fg ?? shade(base, 16),
  '--btn-border': tint(base, 40),
  '--btn-bg-subtle': tint(base, 80),
  '--btn-bg-muted': tint(base, 60),
  '--btn-focus-ring': tint(base, 50),
});

// `.theme-secondary` is a light gray fill with dark text
const neutralButtonColors = (theme: Theme, fg?: string): CSSObject => {
  const gray = theme.palette.secondary.main;

  return {
    ...buttonColors(gray, {
      bg: tint(gray, 80),
      contrast: theme.palette.text.primary,
      fg,
    }),
    '--btn-bg-subtle': tint(gray, 90),
    '--btn-bg-muted': tint(gray, 80),
  };
};

const buttonStyle = (
  base: CSSObject,
  hover: CSSObject,
  active: CSSObject,
): CSSObject => ({
  ...base,
  // Disabled buttons keep their colors and fade instead of turning gray.
  '&.Mui-disabled': { ...base, opacity: 0.65 },
  '@media (hover: hover)': { '&:hover': hover },
  '&:active': active,
});

// `.form-control`
const formControl: CSSObject = {
  backgroundColor: '#fff',
  border: `1px solid ${borderColor}`,
  borderRadius: radius.base,
  transition: 'border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out',
  '&.Mui-focused': {
    borderColor: '#86b7fe',
    boxShadow: focusRing(blue),
  },
  '&.Mui-error': { borderColor: red },
  '&.Mui-error.Mui-focused': { boxShadow: focusRing(red) },
  '&.Mui-disabled': { backgroundColor: '#e9ecef' },
};

// `.dropdown-menu`
const dropdownMenu: CSSObject = {
  border: translucentBorder,
  borderRadius: radius.base,
  boxShadow: shadow,
};

// `.alert-*`
const alertVariant = (
  severity: 'success' | 'info' | 'warning' | 'error',
  color: string,
  backgroundColor: string,
  border: string,
) => ({
  props: { variant: 'standard' as const, severity },
  style: {
    color,
    backgroundColor,
    borderColor: border,
    '& .MuiAlert-icon': { color: 'inherit' },
  },
});

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: blue,
      light: '#6ea8fe',
      dark: '#0b5ed7',
      contrastText: '#fff',
    },
    secondary: {
      main: '#6c757d',
      light: '#a7acb1',
      dark: '#5c636a',
      contrastText: '#fff',
    },
    success: {
      main: '#198754',
      light: '#75b798',
      dark: '#157347',
      contrastText: '#fff',
    },
    // cyan-700, not Bootstrap's cyan-500: `info.main` is used as text color
    // (icons, prescription headings), where cyan-500 is illegible on white.
    info: {
      main: '#087990',
      light: '#3dd5f3',
      dark: '#055160',
      contrastText: '#fff',
    },
    // Dark amber because `warning.main` is used as text color too; filled
    // buttons and chips use Bootstrap's yellow (`warningFill`).
    warning: {
      main: '#856404',
      light: '#ffda6a',
      dark: '#664d03',
      contrastText: '#fff',
    },
    error: {
      main: red,
      light: '#ea868f',
      dark: '#bb2d3b',
      contrastText: '#fff',
    },
    background: { default: '#fff', paper: '#fff' },
    text: {
      primary: bodyColor,
      secondary: '#6c757d',
      disabled: '#adb5bd',
    },
    divider: borderColor,
    DataGrid: { headerBg: tertiaryBg },
  },

  typography: {
    // Siemreap supplies the Khmer glyphs missing from the Latin fonts.
    fontFamily:
      'system-ui, -apple-system, "Segoe UI", "Roboto Variable", "Helvetica Neue", "Noto Sans", "Siemreap", Arial, sans-serif',
    fontSize: 14,
    h1: { fontSize: '2.5rem', fontWeight: 500, lineHeight: 1.2 },
    h2: { fontSize: '2rem', fontWeight: 500, lineHeight: 1.2 },
    h3: { fontSize: '1.75rem', fontWeight: 500, lineHeight: 1.2 },
    h4: { fontSize: '1.5rem', fontWeight: 500, lineHeight: 1.2 },
    h5: { fontSize: '1.25rem', fontWeight: 500, lineHeight: 1.2 },
    h6: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.2 },
    button: { fontWeight: 400, lineHeight: 1.5, textTransform: 'none' },
  },

  shape: { borderRadius: radius.base },

  components: {
    // Bootstrap has no ripple; keyboard focus is shown with its focus ring.
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focusVisible': {
            boxShadow: focusRing(theme.palette.primary.main),
          },
        }),
      },
    },

    // Bootstrap 6 buttons: `contained` is `.btn-solid`, `outlined` is
    // `.btn-outline`, `subtle` is `.btn-subtle` and `text` is `.btn-text`.
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          gap: 6,
          minWidth: 0,
          minHeight: 38,
          padding: '5px 12px',
          fontSize: '1rem',
          whiteSpace: 'nowrap',
          border: '1px solid transparent',
          borderRadius: radius.lg,
          transition:
            'color 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out',
          '&.Mui-focusVisible': {
            boxShadow: 'none',
            outline: '3px solid var(--btn-focus-ring)',
            outlineOffset: 1,
          },
        },
        sizeSmall: {
          minHeight: 32,
          padding: '3px 10px',
          fontSize: '0.875rem',
        },
        sizeLarge: {
          minHeight: 44,
          padding: '7px 16px',
          borderRadius: radius.xl,
        },
        // The button's `gap` spaces the icons.
        startIcon: { margin: 0 },
        endIcon: { margin: 0 },
      },
      variants: [
        ...(['primary', 'success', 'info', 'error'] as const).map((color) => ({
          props: { color },
          style: ({ theme }: { theme: Theme }) =>
            buttonColors(theme.palette[color].main),
        })),
        {
          props: { color: 'warning' },
          style: ({ theme }) =>
            buttonColors(yellow, {
              contrast: '#000',
              fg: theme.palette.warning.main,
            }),
        },
        {
          props: { color: 'secondary' },
          style: ({ theme }) => neutralButtonColors(theme),
        },
        {
          props: { color: 'inherit' },
          style: ({ theme }) => neutralButtonColors(theme, 'currentColor'),
        },
        {
          props: { variant: 'contained' },
          style: buttonStyle(
            { color: 'var(--btn-contrast)', backgroundColor: 'var(--btn-bg)' },
            { backgroundColor: hoverShade('var(--btn-bg)') },
            { backgroundColor: activeShade('var(--btn-bg)') },
          ),
        },
        {
          props: { variant: 'outlined' },
          style: buttonStyle(
            {
              color: 'var(--btn-fg)',
              backgroundColor: 'transparent',
              border: '1px solid var(--btn-border)',
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: hoverShade('var(--btn-bg)'),
              borderColor: hoverShade('var(--btn-bg)'),
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: activeShade('var(--btn-bg)'),
              borderColor: activeShade('var(--btn-bg)'),
            },
          ),
        },
        {
          props: { variant: 'subtle' },
          style: buttonStyle(
            { color: 'var(--btn-fg)', backgroundColor: 'var(--btn-bg-subtle)' },
            {
              backgroundColor:
                'color-mix(in oklch, var(--btn-bg-muted) 50%, var(--btn-bg-subtle))',
            },
            { backgroundColor: 'var(--btn-bg-subtle)' },
          ),
        },
        {
          props: { variant: 'text' },
          style: buttonStyle(
            { color: 'var(--btn-fg)', backgroundColor: 'transparent' },
            { backgroundColor: 'var(--btn-bg-subtle)' },
            { backgroundColor: 'var(--btn-bg-subtle)' },
          ),
        },
      ],
    },

    // `.btn-icon`: a rounded square instead of a circle
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: radius.lg } },
    },

    // Bootstrap 6 `.nav-tabs`
    MuiTabs: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 0,
          boxShadow: `inset 0 -1px ${theme.palette.divider}`,
        }),
        list: { gap: 2 },
        indicator: { display: 'none' },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => {
          const gray = theme.palette.secondary.main;

          return {
            ...theme.typography.body1,
            minHeight: 0,
            minWidth: 0,
            maxWidth: 'none',
            padding: '6px 12px',
            textTransform: 'none',
            whiteSpace: 'nowrap',
            color: shade(gray, 32),
            border: '1px solid transparent',
            borderBottomColor: theme.palette.divider,
            borderRadius: `${radius.lg}px ${radius.lg}px 0 0`,
            transition:
              'color 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out',
            '&:hover': {
              color: theme.palette.text.primary,
              backgroundColor: tertiaryBg,
              borderColor: tint(gray, 70),
              borderBottomColor: theme.palette.divider,
            },
            '&.Mui-selected': {
              color: theme.palette.text.primary,
              backgroundColor: theme.palette.background.paper,
              borderColor: theme.palette.divider,
              borderBottomColor: theme.palette.background.paper,
            },
            // The scrollable tab list clips focus rings outside the tab.
            '&.Mui-focusVisible': {
              boxShadow: 'none',
              outline: `3px solid ${tint(theme.palette.primary.main, 50)}`,
              outlineOffset: -3,
            },
          };
        },
      },
    },

    MuiTextField: {
      defaultProps: { size: 'small' },
    },

    // The shared form fields use the `standard` variant: render it as a
    // Bootstrap form control with a static label above the box.
    MuiInputLabel: {
      variants: [
        {
          props: { variant: 'standard' },
          style: {
            position: 'static',
            transform: 'none',
            maxWidth: '100%',
            marginBottom: 4,
            fontSize: '0.875rem',
            lineHeight: 1.5,
            color: bodyColor,
            '&.Mui-focused, &.Mui-error': { color: bodyColor },
          },
        },
      ],
    },

    MuiInput: {
      defaultProps: { disableUnderline: true },
      styleOverrides: {
        root: {
          ...formControl,
          'label + &, .MuiInputLabel-root + &': { marginTop: 0 },
          '&.MuiInputBase-multiline': { padding: 0 },
          '&.MuiInputBase-adornedStart': { paddingLeft: 12 },
          '&.MuiInputBase-adornedEnd': { paddingRight: 12 },
        },
        input: {
          padding: '6px 12px',
          minHeight: 24,
          // The label never overlaps the field, so placeholders stay visible.
          'label[data-shrink=false] + .MuiInputBase-formControl &': {
            '&::placeholder': { opacity: '0.5 !important' },
          },
        },
      },
    },

    MuiPickersInput: {
      defaultProps: { disableUnderline: true },
      styleOverrides: {
        root: {
          ...formControl,
          minHeight: 38,
          padding: '0 12px',
          'label + &': { marginTop: 0 },
          // Keep the date format visible while the field is empty.
          'label[data-shrink=false] + & .MuiPickersInputBase-sectionsContainer':
            { opacity: 0.5 },
        },
      },
    },

    MuiSelect: {
      styleOverrides: {
        icon: { right: 7 },
      },
    },

    MuiAutocomplete: {
      styleOverrides: {
        root: {
          '& .MuiInput-root.MuiInputBase-root': {
            paddingBottom: 0,
            '& .MuiInput-input': { padding: '6px 4px 6px 12px' },
          },
        },
        endAdornment: { right: 7 },
        paper: dropdownMenu,
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor },
          '&:hover:not(.Mui-focused, .Mui-error, .Mui-disabled) .MuiOutlinedInput-notchedOutline':
            { borderColor },
          '&.Mui-focused': { boxShadow: focusRing(blue) },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#86b7fe',
            borderWidth: 1,
          },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: red },
          '&.Mui-error.Mui-focused': { boxShadow: focusRing(red) },
        },
      },
    },

    MuiFormHelperText: {
      styleOverrides: {
        root: { marginTop: 4, fontSize: '0.875em' },
      },
    },

    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: { border: translucentBorder },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: borderColor, padding: '8px 12px' },
        head: { fontWeight: 700 },
      },
    },

    // `.table .table-striped .table-hover` with a `.table-light` header
    MuiDataGrid: {
      defaultProps: {
        rowHeight: 44,
        columnHeaderHeight: 44,
        // Class-based stripes: `:nth-child` would shift as rows virtualize.
        getRowClassName: ({ indexRelativeToCurrentPage }) =>
          indexRelativeToCurrentPage % 2 === 0 ? 'row-striped' : '',
      },
      styleOverrides: {
        root: {
          '--DataGrid-rowBorderColor': borderColor,
          borderColor,
          '& .MuiDataGrid-withBorderColor': { borderColor },
          '& .row-striped:not(.Mui-selected)': {
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
          },
          // The resize handle stays usable but only shows over the header.
          '@media (hover: hover)': {
            '& .MuiDataGrid-row:not(.Mui-selected):hover': {
              backgroundColor: 'rgba(0, 0, 0, 0.075)',
            },
            '& .MuiDataGrid-columnHeaders:not(:hover) .MuiDataGrid-columnSeparator':
              { opacity: 0 },
          },
          '& .MuiTablePagination-actions .MuiIconButton-root': {
            color: blue,
            border: 0,
            backgroundColor: 'transparent',
            '&:hover': { backgroundColor: 'transparent' },
            '&.Mui-disabled': {
              color: '#6c757d',
              backgroundColor: 'transparent',
            },
          },
        },
        columnHeaderTitle: { fontWeight: 700 },
        cell: { padding: '0 12px' },
        columnHeader: { padding: '0 12px' },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: { borderRadius: radius.base },
        label: { fontWeight: 600 },
      },
      variants: [
        {
          props: { variant: 'filled', color: 'warning' },
          style: warningFill,
        },
      ],
    },

    MuiAlert: {
      styleOverrides: {
        root: { border: '1px solid transparent' },
      },
      variants: [
        alertVariant('success', '#0a3622', '#d1e7dd', '#a3cfbb'),
        alertVariant('info', '#055160', '#cff4fc', '#9eeaf9'),
        alertVariant('warning', '#664d03', '#fff3cd', '#ffe69c'),
        alertVariant('error', '#58151c', '#f8d7da', '#f1aeb5'),
      ],
    },

    MuiDialog: {
      styleOverrides: {
        paper: {
          border: translucentBorder,
          borderRadius: radius.lg,
          boxShadow: shadow,
        },
      },
    },

    MuiMenu: {
      styleOverrides: { paper: dropdownMenu },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: radius.base,
          backgroundColor: '#000',
          fontSize: '0.875rem',
          fontWeight: 400,
        },
      },
    },
  },
});

export default responsiveFontSizes(theme);
