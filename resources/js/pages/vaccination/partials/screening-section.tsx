import { AssignmentTurnedIn } from '@mui/icons-material';
import { Button, Chip, Paper, Stack, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { IVaccinationScreening } from '@/interfaces';

import ScreeningForm from './screening-form';
import { SCREENING_OUTCOME_LABELS } from './status-labels';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccineId: number;
  screening: IVaccinationScreening | null;
};

const ScreeningSection = ({
  patientId,
  visitId,
  vaccineId,
  screening,
}: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();

  const openScreening = () => {
    openModal({
      title: 'Screening',
      content: (
        <ScreeningForm
          patientId={patientId}
          visitId={visitId}
          vaccineId={vaccineId}
        />
      ),
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Screening
        </Typography>
        {can('create_vaccination') && (
          <Button
            variant="outlined"
            startIcon={<AssignmentTurnedIn />}
            onClick={openScreening}
          >
            {screening ? 'Update screening' : 'Start screening'}
          </Button>
        )}
      </Stack>
      {screening ? (
        <Stack
          direction="row"
          spacing={1}
          sx={{ flexWrap: 'wrap', alignItems: 'center' }}
        >
          <Chip
            size="small"
            color={screening.eligible ? 'success' : 'error'}
            label={screening.eligible ? 'Eligible' : 'Not eligible'}
          />
          <Chip
            size="small"
            label={SCREENING_OUTCOME_LABELS[screening.outcome]}
          />
          <Chip
            size="small"
            variant="outlined"
            label={
              screening.consent_given ? 'Consent given' : 'Consent missing'
            }
          />
          {screening.reason && (
            <Typography variant="body2" color="text.secondary">
              {screening.reason}
            </Typography>
          )}
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">
          No screening recorded for this vaccine.
        </Typography>
      )}
    </Paper>
  );
};

export default ScreeningSection;
