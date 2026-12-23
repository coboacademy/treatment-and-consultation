import type { ReactNode } from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';

type Props = {
  children: ReactNode;
  sx?: SxProps<Theme>;
};

const NoPrint = ({ children, sx }: Props) => {
  return (
    <Box className="no-print" sx={sx}>
      {children}
    </Box>
  );
};

export default NoPrint;
