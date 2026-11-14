import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#4a7a4a',
      light: '#7aab7a',
      dark: '#3d633d',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#213C51',
      light: '#bd9c82',
      dark: '#1A3041',
      contrastText: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto Variable", "Siemreap", system-ui, sans-serif',
    button: {
      textTransform: 'none',
    },
  },
});

export default theme;
