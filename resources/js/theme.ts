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

declare module '@mui/material/styles' {
  interface Palette {
    border: {
      translucent: string;
    };
  }

  interface PaletteOptions {
    border?: {
      translucent: string;
    };
  }
}

const blue = '#0d6efd';
const red = '#dc3545';
const bodyColor = '#212529';
const borderColor = '#dee2e6';
const tertiaryBg = '#f8f9fa';
const translucentBorderColor = 'rgba(0, 0, 0, 0.175)';
const translucentBorder = `1px solid ${translucentBorderColor}`;
const shadow = '0 0.5rem 1rem rgba(0, 0, 0, 0.15)';
const focusRing = (color: string) => `0 0 0 0.25rem ${alpha(color, 0.25)}`;

const yellow = '#ffc107';
const cyan = '#0dcaf0';
const chipColors = {
  default: 'oklch(60% .02 245)',
  primary: 'oklch(60% .24 240)',
  secondary: 'oklch(60% .02 245)',
  success: 'oklch(64% .22 160)',
  error: 'oklch(60% .22 20)',
  warning: 'oklch(88% .24 88)',
  info: 'oklch(69% .22 220)',
};

const radius = { sm: 4, base: 6, lg: 8, xl: 12 };

const tint = (color: string, percent: number) =>
  `color-mix(in oklab, #fff ${percent}%, ${color})`;
const shade = (color: string, percent: number) =>
  `color-mix(in oklab, #000 ${percent}%, ${color})`;
const buttonTint = (color: string, percent: number) =>
  `color-mix(in srgb, #fff ${percent}%, ${color})`;
const buttonShade = (color: string, percent: number) =>
  `color-mix(in srgb, #000 ${percent}%, ${color})`;

const buttonColors = (
  base: string,
  roles: { contrast?: string; fg?: string; light?: boolean } = {},
): CSSObject => {
  const contrast = roles.contrast ?? '#fff';
  const isLight = roles.light ?? contrast === '#000';

  return {
    '--btn-bg': base,
    '--btn-border': base,
    '--btn-contrast': contrast,
    '--btn-fg': roles.fg ?? base,
    '--btn-hover-bg': isLight ? buttonTint(base, 15) : buttonShade(base, 15),
    '--btn-hover-border': isLight ? buttonTint(base, 10) : buttonShade(base, 20),
    '--btn-active-bg': isLight ? buttonTint(base, 20) : buttonShade(base, 20),
    '--btn-active-border': isLight
      ? buttonTint(base, 10)
      : buttonShade(base, 25),
    '--btn-focus-ring': alpha(base, 0.5),
    '--btn-bg-subtle': tint(base, 80),
    '--btn-bg-muted': tint(base, 60),
  };
};

const neutralButtonColors = (theme: Theme, fg?: string): CSSObject => {
  const gray = theme.palette.secondary.main;

  return {
    '--btn-bg': 'currentColor',
    '--btn-border': 'currentColor',
    '--btn-contrast': theme.palette.background.paper,
    '--btn-fg': fg ?? gray,
    '--btn-hover-bg': 'currentColor',
    '--btn-hover-border': 'currentColor',
    '--btn-active-bg': 'currentColor',
    '--btn-active-border': 'currentColor',
    '--btn-focus-ring': alpha(gray, 0.5),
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
  '&.Mui-disabled': { ...base, opacity: 0.65 },
  '@media (hover: hover)': { '&:hover': hover },
  '&:active': active,
});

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

const dropdownMenu: CSSObject = {
  border: translucentBorder,
  borderRadius: radius.base,
  boxShadow: shadow,
};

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
    info: {
      main: '#087990',
      light: '#3dd5f3',
      dark: '#055160',
      contrastText: '#fff',
    },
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
    border: { translucent: translucentBorderColor },
    DataGrid: { headerBg: tertiaryBg },
  },

  typography: {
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

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          gap: 6,
          minWidth: 0,
          minHeight: 38,
          padding: '0.375rem 0.75rem',
          fontSize: '1rem',
          whiteSpace: 'nowrap',
          border: '1px solid transparent',
          borderRadius: '0.25rem',
          transition:
            'color 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out',
          '&.Mui-focusVisible': {
            boxShadow: 'none',
            outline: '3px solid var(--btn-focus-ring)',
            outlineOffset: 1,
          },
        },
        sizeSmall: {
          minHeight: 31,
          padding: '0.25rem 0.5rem',
          fontSize: '0.875rem',
          borderRadius: '0.2rem',
        },
        sizeLarge: {
          minHeight: 48,
          padding: '0.5rem 1rem',
          fontSize: '1.25rem',
          borderRadius: '0.3rem',
        },
        startIcon: { margin: 0 },
        endIcon: { margin: 0 },
      },
      variants: [
        ...(['primary', 'secondary', 'success', 'error'] as const).map(
          (color) => ({
            props: { color },
            style: ({ theme }: { theme: Theme }) =>
              buttonColors(theme.palette[color].main, {
                contrast: theme.palette[color].contrastText,
              }),
          }),
        ),
        {
          props: { color: 'info' },
          style: ({ theme }) =>
            buttonColors(cyan, {
              contrast: '#000',
              fg: theme.palette.info.main,
            }),
        },
        {
          props: { color: 'warning' },
          style: ({ theme }) =>
            buttonColors(yellow, {
              contrast: '#000',
              fg: theme.palette.warning.main,
            }),
        },
        {
          props: { color: 'inherit' },
          style: ({ theme }) => neutralButtonColors(theme, 'currentColor'),
        },
        {
          props: { variant: 'contained' },
          style: buttonStyle(
            {
              color: 'var(--btn-contrast)',
              backgroundColor: 'var(--btn-bg)',
              borderColor: 'var(--btn-border)',
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: 'var(--btn-hover-bg)',
              borderColor: 'var(--btn-hover-border)',
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: 'var(--btn-active-bg)',
              borderColor: 'var(--btn-active-border)',
            },
          ),
        },
        {
          props: { variant: 'outlined' },
          style: buttonStyle(
            {
              color: 'var(--btn-fg)',
              backgroundColor: 'transparent',
              borderColor: 'var(--btn-border)',
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: 'var(--btn-bg)',
              borderColor: 'var(--btn-border)',
            },
            {
              color: 'var(--btn-contrast)',
              backgroundColor: 'var(--btn-bg)',
              borderColor: 'var(--btn-border)',
            },
          ),
        },
        {
          props: { variant: 'subtle' },
          style: buttonStyle(
            { color: 'var(--btn-fg)', backgroundColor: 'var(--btn-bg-subtle)' },
            { backgroundColor: 'var(--btn-bg-muted)' },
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

    MuiIconButton: {
      styleOverrides: { root: { borderRadius: radius.lg } },
    },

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
            fontSize: '0.875rem',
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
          padding: '0 4px 0 12px',
          'label + &': { marginTop: 0 },
          '& .MuiPickersInputBase-sectionsContainer': { padding: 0 },
          '& .MuiInputAdornment-positionEnd .MuiIconButton-root': {
            padding: 4,
          },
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
        root: ({ theme }) => ({ border: `1px solid ${theme.palette.divider}` }),
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: borderColor, padding: '8px 12px' },
        head: { fontWeight: 700 },
      },
    },

    MuiDataGrid: {
      defaultProps: {
        rowHeight: 44,
        columnHeaderHeight: 44,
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
        root: {
          height: '1.75rem',
          paddingInline: '0.625rem',
          gap: '0.3125rem',
          border: '1px solid transparent',
          borderRadius: '50rem',
          fontSize: '0.875rem',
          fontWeight: 400,
          lineHeight: '1.25rem',
          '& .MuiChip-avatar': {
            width: '1.25rem',
            height: '1.25rem',
            margin: 0,
            marginInlineStart: '-0.375rem',
          },
          '& .MuiChip-icon, & .MuiChip-deleteIcon': {
            color: 'inherit',
            fontSize: '1rem',
            margin: 0,
          },
          '& .MuiChip-deleteIcon': {
            opacity: 0.65,
            '&:hover': { color: 'inherit', opacity: 1 },
          },
        },
        label: { padding: 0 },
      },
      variants: (Object.keys(chipColors) as (keyof typeof chipColors)[]).map(
        (color) => {
          const base = chipColors[color];
          const neutral = color === 'default' || color === 'secondary';
          const backgroundColor = tint(base, neutral ? 90 : 80);
          const selected = color === 'default' ? chipColors.primary : base;
          const selectedBackground =
            color === 'secondary' ? tint(base, 80) : selected;
          const light =
            color === 'warning' || color === 'info' || color === 'secondary';

          return {
            props: { color },
            style: {
              color:
                color === 'default'
                  ? bodyColor
                  : shade(base, color === 'warning' ? 32 : 16),
              backgroundColor,
              '&.MuiChip-clickable:hover': {
                backgroundColor: tint(base, neutral ? 80 : 60),
              },
              '&.Mui-focusVisible': {
                outline: `3px solid ${tint(selected, 50)}`,
                backgroundColor,
              },
              '&[aria-pressed="true"], &[aria-selected="true"], &.active': {
                backgroundColor: selectedBackground,
                color: light ? bodyColor : '#fff',
                '&.MuiChip-clickable:hover': {
                  backgroundColor: selectedBackground,
                  opacity: 0.9,
                },
              },
            },
          };
        },
      ),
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
