import { Box } from '@mui/material';

import { DOSE_SLOTS, type DoseSlots } from './dose-slots';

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
            {`${label} ${doses[name]} ${unitName}`}
          </Box>
        ),
      )}
      {notes && <Box component="span">{notes}</Box>}
    </Box>
  );
};

export default PrescriptionUsage;
