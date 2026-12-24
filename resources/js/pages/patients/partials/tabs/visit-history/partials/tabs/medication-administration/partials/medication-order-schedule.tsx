import { AccessTime } from '@mui/icons-material';
import { Box } from '@mui/material';

import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';

type Props = {
  status: IMedicationOrder['status'];
  lastGivenAt: string | null;
  nextDose: IMedicationAdministration | null;
};

const NO_NEXT_DOSE_LABELS: Record<IMedicationOrder['status'], string> = {
  active: 'None scheduled',
  on_hold: 'None scheduled',
  stopped: 'Stopped',
  completed: 'Completed',
};

const MedicationOrderSchedule = ({ status, lastGivenAt, nextDose }: Props) => {
  const entries = [
    {
      label: 'Last',
      value: lastGivenAt ? formatCreatedDateTime(lastGivenAt) : 'Not given',
      iconColor: 'text.secondary',
      color: lastGivenAt ? 'text.primary' : 'text.secondary',
    },
    {
      label: 'Next',
      value: nextDose
        ? formatCreatedDateTime(nextDose.scheduled_at)
        : NO_NEXT_DOSE_LABELS[status],
      iconColor: nextDose ? 'primary.main' : 'text.secondary',
      color: nextDose ? 'text.primary' : 'text.secondary',
    },
  ];

  return (
    <Box sx={{ px: 3, py: 2, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
      {entries.map(({ label, value, iconColor, color }) => (
        <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AccessTime sx={{ fontSize: 14, color: iconColor }} />
          <Box sx={{ fontSize: 12, color: 'text.secondary' }}>{label}:</Box>
          <Box sx={{ fontSize: 13, fontWeight: 500, color }}>{value}</Box>
        </Box>
      ))}
    </Box>
  );
};

export default MedicationOrderSchedule;
