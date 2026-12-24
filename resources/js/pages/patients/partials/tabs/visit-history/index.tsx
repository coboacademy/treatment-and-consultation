import { router, usePage } from '@inertiajs/react';
import { PlayArrow, ViewSidebarOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Divider,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatient, IVisit, IVisitWithMetaData } from '@/interfaces';
import { getKhmerName } from '@/utils/helpers';

import VisitHistoryDrawer from './partials/visit-history-drawer';
import VisitHistoryPanel from './partials/visit-history-panel';
import VisitList from './partials/visit-list';
import VisitSummary from './partials/visit-summary';
import VisitTabs from './partials/visit-tabs';

type Props = {
  patient: IPatient;
  isPanelOpen: boolean;
  onPanelOpenChange: (isOpen: boolean) => void;
};

const VisitHistory = ({ patient, isPanelOpen, onPanelOpenChange }: Props) => {
  const { selectedVisit, allVisits } = usePage<{
    selectedVisit: IVisitWithMetaData | null;
    allVisits: IVisit[];
  }>().props;
  const { can } = usePermissions();
  const { openAlert } = useModal();
  const { toast } = useToast();
  const [isVisitDrawerOpen, setIsVisitDrawerOpen] = useState(false);
  const [isStartingVisit, setIsStartingVisit] = useState(false);

  const canCreateVisit = can('create_visit');
  const hasActiveVisit = allVisits.some(({ status }) => status === 'active');
  const canStartVisit = canCreateVisit && !hasActiveVisit;

  const handleAdmit = (visitId: number) => {
    openAlert({
      message: 'Admit this visit?',
      description: 'The patient will be admitted for inpatient care.',
      variant: 'info',
      confirmLabel: 'Admit patient',
      onConfirm: () => router.patch(route('visits.admit', visitId)),
    });
  };

  const handleClose = (visitId: number) => {
    openAlert({
      message: 'Close this visit?',
      description: 'The visit will be marked as closed.',
      variant: 'warning',
      confirmLabel: 'Close visit',
      onConfirm: () =>
        router.patch(
          route('visits.close', visitId),
          {},
          {
            onError: (errors) => {
              const message = Object.values(errors)[0];
              toast(
                typeof message === 'string'
                  ? message
                  : 'Unable to close this visit.',
                { variant: 'error' },
              );
            },
          },
        ),
    });
  };

  const handleVisitSelect = (visitId: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set('visit', String(visitId));
    url.searchParams.set('section', 'visit-history');
    url.searchParams.delete('page');
    url.searchParams.delete('search');
    router.visit(url.pathname + url.search, { preserveState: true });
  };

  const startNewVisit = () => {
    router.post(
      route('patients.visits.store', patient.id),
      {},
      {
        onStart: () => setIsStartingVisit(true),
        onSuccess: () => setIsVisitDrawerOpen(false),
        onError: () => {
          toast('Unable to start a new visit.', { variant: 'error' });
        },
        onFinish: () => setIsStartingVisit(false),
      },
    );
  };

  const handleStartNewVisit = () => {
    if (!canStartVisit || isStartingVisit) {
      return;
    }

    openAlert({
      message: 'Start a new visit?',
      description: `This will start a new outpatient visit (OPD) for ${getKhmerName(patient)}.`,
      variant: 'primary',
      confirmLabel: 'Start visit',
      onConfirm: startNewVisit,
    });
  };

  const visitList = (
    <>
      {canCreateVisit && (
        <Button
          fullWidth
          variant="contained"
          startIcon={<PlayArrow sx={{ fontSize: 16 }} />}
          onClick={handleStartNewVisit}
          disabled={!canStartVisit || isStartingVisit}
          sx={{ mb: 1 }}
        >
          Start New Visit
        </Button>
      )}
      <VisitList
        allVisits={allVisits}
        selectedVisit={selectedVisit}
        onVisitSelect={handleVisitSelect}
        onAdmit={handleAdmit}
        onClose={handleClose}
      />
    </>
  );

  if (!selectedVisit) {
    return (
      <Paper
        className="no-print"
        variant="outlined"
        sx={{
          px: 4,
          py: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
          No visits yet
        </Typography>
        {canStartVisit && (
          <Button
            variant="contained"
            size="small"
            startIcon={<PlayArrow sx={{ fontSize: 16 }} />}
            onClick={handleStartNewVisit}
            disabled={isStartingVisit}
          >
            Start New Visit
          </Button>
        )}
      </Paper>
    );
  }

  return (
    <>
      <Paper
        sx={{
          display: 'flex',
          height: '100%',
          minHeight: 320,
          overflow: 'hidden',
          borderRadius: 3,
          boxShadow: 'none',
          bgcolor: 'background.paper',
        }}
      >
        <VisitHistoryPanel
          isOpen={isPanelOpen}
          onCollapse={() => onPanelOpenChange(false)}
        >
          {visitList}
        </VisitHistoryPanel>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box
            sx={{
              px: { xs: 1.5, md: 2.5 },
              py: 1.5,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Stack
              direction="row"
              sx={{ minWidth: 0, alignItems: 'center', gap: 1.5 }}
            >
              {!isPanelOpen && (
                <Tooltip title="Show visit history">
                  <IconButton
                    aria-label="Show visit history"
                    aria-expanded={isPanelOpen}
                    aria-controls="visit-history-panel"
                    onClick={() => onPanelOpenChange(true)}
                    sx={{ display: { xs: 'none', md: 'inline-flex' } }}
                  >
                    <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Show visit history">
                <IconButton
                  aria-label="Show visit history"
                  aria-haspopup="dialog"
                  onClick={() => setIsVisitDrawerOpen(true)}
                  sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                >
                  <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                </IconButton>
              </Tooltip>
              <Divider
                orientation="vertical"
                flexItem
                sx={{
                  display: {
                    xs: 'block',
                    md: isPanelOpen ? 'none' : 'block',
                  },
                }}
              />
              <VisitSummary visit={selectedVisit} />
            </Stack>
            {canStartVisit && (
              <Button
                sx={{
                  display: {
                    xs: 'inline-flex',
                    md: isPanelOpen ? 'none' : 'inline-flex',
                  },
                }}
                variant="contained"
                size="small"
                startIcon={<PlayArrow sx={{ fontSize: 16 }} />}
                onClick={handleStartNewVisit}
                disabled={isStartingVisit}
              >
                Start New Visit
              </Button>
            )}
          </Box>
          <VisitTabs patient={patient} visit={selectedVisit} />
        </Box>
      </Paper>

      <VisitHistoryDrawer
        isOpen={isVisitDrawerOpen}
        onClose={() => setIsVisitDrawerOpen(false)}
      >
        {visitList}
      </VisitHistoryDrawer>
    </>
  );
};

export default VisitHistory;
