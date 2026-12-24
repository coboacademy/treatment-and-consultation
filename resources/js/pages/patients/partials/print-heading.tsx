import { Box } from '@mui/material';

import ClinicHeading from './clinic-heading';

const PrintHeading = () => {
  return (
    <Box sx={{ position: 'relative' }}>
      <Box
        component="img"
        src="/storage/logo-standalone-no-bg.png"
        alt="logo"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 80,
          height: 80,
          objectFit: 'contain',
        }}
      />
      <ClinicHeading titleSize="1.2rem" />
    </Box>
  );
};

export default PrintHeading;
