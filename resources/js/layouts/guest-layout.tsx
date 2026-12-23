import { Box, Paper } from '@mui/material';

type Props = {
  children: React.ReactNode;
};

const GuestLayout = ({ children }: Props) => {
  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        minHeight: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        px: { xs: 2, sm: 4 },
        py: 6,
        background: '#ffffff',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 448,
          p: 4,
          borderRadius: 4,
          boxShadow: '0px 20px 50px -10px rgba(0, 0, 0, 0.2)',
        }}
      >
        {children}
      </Paper>
    </Box>
  );
};

export default GuestLayout;
