import { ViewSidebarOutlined } from '@mui/icons-material';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type Props = {
  isOpen: boolean;
  onCollapse: () => void;
  children: ReactNode;
};

const VISIT_HISTORY_WIDTH = 'clamp(252px, 24%, 315px)';

const VisitHistoryPanel = ({ isOpen, onCollapse, children }: Props) => (
  <Box
    component="aside"
    id="visit-history-panel"
    aria-label="Visit History"
    aria-hidden={!isOpen}
    inert={!isOpen}
    sx={{
      display: { xs: 'none', md: 'flex' },
      width: isOpen ? VISIT_HISTORY_WIDTH : 0,
      flex: '0 0 auto',
      flexDirection: 'column',
      contain: 'size',
      overflow: 'hidden',
      borderRight: isOpen ? 1 : 0,
      borderColor: 'divider',
      bgcolor: 'background.paper',
    }}
  >
    <Box
      sx={{
        p: 1.75,
        minWidth: VISIT_HISTORY_WIDTH,
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 0.5,
        }}
      >
        <Typography sx={{ fontSize: 18, fontWeight: 650 }}>Visits</Typography>
        <Tooltip title="Collapse visit history">
          <IconButton
            aria-label="Collapse visit history"
            aria-expanded={isOpen}
            aria-controls="visit-history-panel"
            onClick={onCollapse}
          >
            <ViewSidebarOutlined sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
      </Box>
      {children}
    </Box>
  </Box>
);

export default VisitHistoryPanel;
