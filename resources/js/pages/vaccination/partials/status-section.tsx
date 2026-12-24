import { router } from '@inertiajs/react';
import { PlayArrow } from '@mui/icons-material';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';

import { usePermissions } from '@/hooks/use-permissions';
import type { IVaccinationWorkflowVaccine } from '@/interfaces';
import { formatVaccinationDate } from '@/utils/format';

import VaccineStatusCard from './vaccine-status-card';

type Props = {
  patientId: number;
  vaccine: IVaccinationWorkflowVaccine;
  protocolNote?: string | null;
};

const StatusSection = ({ patientId, vaccine, protocolNote }: Props) => {
  const { can } = usePermissions();
  const { status } = vaccine;
  const canStartSeries =
    can('create_vaccination') &&
    !status.series_id &&
    ['no_history', 'interrupted', 'invalid'].includes(status.status);

  const startSeries = () => {
    router.post(route('vaccination.series.store', patientId), {
      vaccine_id: vaccine.id,
    });
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
      >
        <Box>
          <Typography variant="h6">{vaccine.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {vaccine.description ?? '—'}
          </Typography>
        </Box>
        {canStartSeries && (
          <Button
            variant="contained"
            startIcon={<PlayArrow />}
            onClick={startSeries}
          >
            Start vaccination series
          </Button>
        )}
      </Stack>
      <VaccineStatusCard status={status} />
      {status.status === 'too_early' && status.next_dose_due_date && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {`Next dose cannot be given before ${formatVaccinationDate(status.next_dose_due_date)}.`}
        </Alert>
      )}
      {status.status === 'complete' && (
        <Alert severity="success" sx={{ mt: 2 }}>
          This patient has completed all recommended doses.
        </Alert>
      )}
      {status.status === 'not_eligible' && (
        <Alert severity="error" sx={{ mt: 2 }}>
          This patient is outside the eligible age range.
        </Alert>
      )}
      {protocolNote && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {protocolNote}
        </Alert>
      )}
    </Paper>
  );
};

export default StatusSection;
