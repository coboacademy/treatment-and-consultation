import { Box } from '@mui/material';

import { DOSE_SLOTS, type DoseSlots } from './dose-slots';

const DOSE_SLOT_LABELS: Record<string, string> = {
  Morning: 'ព្រឹក',
  Afternoon: 'រសៀល',
  Evening: 'ល្ងាច',
  Night: 'យប់',
};

type Props = {
  doses: DoseSlots;
  unitName?: string;
  instruction?: string;
  notes: string | null;
};

const PrescriptionUsage = ({
  doses,
  unitName = '',
  instruction,
  notes,
}: Props) => {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
      {instruction && <Box component="span">{instruction}</Box>}
      {DOSE_SLOTS.filter(({ name }) => Boolean(doses[name])).map(
        ({ name, label }) => (
          <Box key={name} component="span">
            {`${DOSE_SLOT_LABELS[label] ?? label} ${doses[name]} ${unitName}`}
          </Box>
        ),
      )}
      {notes && (
        <Box component="span">
          {instruction || DOSE_SLOTS.some(({ name }) => Boolean(doses[name]))
            ? ', '
            : ''}
          {notes}
        </Box>
      )}
    </Box>
  );
};

export default PrescriptionUsage;
