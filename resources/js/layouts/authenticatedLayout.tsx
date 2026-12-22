import { Box } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import Sidebar from './sidebar';

type Props = {
  children: React.ReactNode;
};

const AuthenticatedLayout = ({ children }: Props) => {
  const theme = useTheme();

  return (
    <Box
      component="main"
      sx={{
        display: 'flex',
        height: '100dvh',
        minHeight: 0,
        overflow: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      <Sidebar />
      <Box
        component="section"
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          width: '100%',
          overflow: 'auto',
          bgcolor: 'background.default',
          backgroundImage: `radial-gradient(ellipse at top right, ${alpha(theme.palette.primary.main, 0.035)} 0%, transparent 48%), linear-gradient(180deg, ${theme.palette.background.paper} 0%, ${alpha(theme.palette.primary.main, 0.018)} 100%)`,
          boxShadow: `inset 10px 0 24px -24px ${alpha(theme.palette.text.primary, 0.25)}`,
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default AuthenticatedLayout;
