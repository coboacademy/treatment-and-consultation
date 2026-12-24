import { Chip, Stack, Typography } from '@mui/material';

import type { IVaccinationStatus } from '@/interfaces';
import { formatVaccinationDate } from '@/utils/format';

import {
  DOSE_STATUS_LABELS,
  getDoseProgress,
  STATUS_COLORS,
} from './status-labels';

type Props = {
  status: IVaccinationStatus;
};

const VaccineStatusCard = ({ status }: Props) => {
  const dueDate = status.next_dose_due_date
    ? formatVaccinationDate(status.next_dose_due_date)
    : '—';

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        p: 2,
        bgcolor: 'grey.50',
        borderRadius: 2,
      }}
    >
      <Chip
        size="small"
        color={STATUS_COLORS[status.status]}
        label={DOSE_STATUS_LABELS[status.status]}
      />
      <Typography variant="body2" color="text.secondary">
        {getDoseProgress(status)}
      </Typography>
      {status.next_dose_number && (
        <Typography variant="body2" color="text.secondary">
          {`Dose ${status.next_dose_number} — ${dueDate}`}
        </Typography>
      )}
    </Stack>
  );
};

export default VaccineStatusCard;
