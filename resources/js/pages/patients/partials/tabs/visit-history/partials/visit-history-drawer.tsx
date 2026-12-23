import { History } from '@mui/icons-material';
import { Box, Divider, Drawer, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
};

const VisitHistoryDrawer = ({ isOpen, onClose, children }: Props) => (
  <Drawer
    anchor="right"
    open={isOpen}
    transitionDuration={0}
    onClose={onClose}
    slotProps={{
      paper: {
        sx: {
          width: 380,
        },
      },
    }}
  >
    <Box sx={{ display: 'flex', height: '100%', flexDirection: 'column' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        <History />
        <Typography variant="h6" sx={{ textAlign: 'center', py: 1 }}>
          Visit History
        </Typography>
      </Box>
      <Divider />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          p: 2,
        }}
      >
        {children}
      </Box>
    </Box>
  </Drawer>
);

export default VisitHistoryDrawer;
