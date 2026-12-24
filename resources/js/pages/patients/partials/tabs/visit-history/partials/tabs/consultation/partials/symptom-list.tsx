import { Box, Grid, Typography } from '@mui/material';

import type { IConsultation } from '@/interfaces';

import {
  getSymptomLabel,
  SYMPTOM_GROUPS,
  SYMPTOM_NOTE_FIELDS,
} from './symptom-groups';
import ValueChip from './value-chip';

type Props = {
  consultation: IConsultation;
};

const SymptomList = ({ consultation }: Props) => {
  const recordedGroups = SYMPTOM_GROUPS.map((group) => ({
    ...group,
    selected: consultation[group.name] ?? [],
    note: (consultation[SYMPTOM_NOTE_FIELDS[group.name]] ?? '').trim(),
  })).filter(({ selected, note }) => selected.length > 0 || note);

  if (recordedGroups.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No symptoms recorded.
      </Typography>
    );
  }

  return (
    <Grid container spacing={2}>
      {recordedGroups.map(({ name, title, options, selected, note }) => (
        <Grid key={name} size={{ xs: 12, sm: 6, md: 4 }}>
          <Box
            sx={{
              height: '100%',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              p: 2,
              minWidth: 0,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {title}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
              {selected.map((value) => (
                <ValueChip
                  key={value}
                  label={getSymptomLabel(options, value)}
                  tone={value === 'NORMAL' ? 'normal' : 'default'}
                />
              ))}
              {note && <ValueChip label={`Others: ${note}`} tone="note" />}
            </Box>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
};

export default SymptomList;
