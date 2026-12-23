import { Box, CircularProgress } from '@mui/material';

const TabLoading = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      py: 8,
    }}
  >
    <CircularProgress size={28} />
  </Box>
);

export default TabLoading;
