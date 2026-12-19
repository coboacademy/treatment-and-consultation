import { Box } from '@mui/material';
import Sidebar from './sidebar';

type Props = {
  children: React.ReactNode;
};

const AuthenticatedLayout = ({ children }: Props) => {
  return (
    <Box
      component="main"
      sx={{
        display: 'flex',
        height: '100dvh',
        minHeight: 0,
        overflow: 'hidden',
        bgcolor: '#f5faf9',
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
          bgcolor: 'background.paper',
          border: '1px solid #ccd6dc',
          borderRadius: '13px',
          my: '9px',
          mr: '9px',
          '@media (max-width:670px)': {
            my: 0,
            mr: 0,
            border: 0,
            borderRadius: 0,
          },
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default AuthenticatedLayout;
