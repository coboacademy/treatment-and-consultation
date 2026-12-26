import { Close, History } from '@mui/icons-material';
import { Box, Drawer, IconButton, Stack, Typography } from '@mui/material';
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
        'aria-labelledby': 'visit-history-drawer-title',
        sx: {
          width: 380,
          maxWidth: '100%',
          bgcolor: 'background.default',
        },
      },
    }}
  >
    <Box sx={{ display: 'flex', height: '100%', flexDirection: 'column' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          px: 2,
          py: 1,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <History color="action" fontSize="small" />
          <Typography id="visit-history-drawer-title" variant="subtitle1" component="h2">
            Visit History
          </Typography>
        </Stack>
        <IconButton aria-label="Close visit history" onClick={onClose}>
          <Close fontSize="small" />
        </IconButton>
      </Box>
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
