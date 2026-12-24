import { Alert, Paper, Stack, Typography } from '@mui/material';

import type { IVaccinationAdverseEvent } from '@/interfaces';
import { formatVaccinationDateTime } from '@/utils/format';

type Props = {
  adverseEvents: IVaccinationAdverseEvent[];
};

const AdverseEventsSection = ({ adverseEvents }: Props) => {
  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
        Adverse events
      </Typography>
      {adverseEvents.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No adverse events recorded.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {adverseEvents.map((event) => (
            <Alert key={event.id} severity="warning">
              <Typography variant="body2">
                {event.reaction} · {event.severity}
              </Typography>
              <Typography variant="caption">
                {event.action_taken ?? '—'} ·{' '}
                {formatVaccinationDateTime(event.created_at)}
              </Typography>
            </Alert>
          ))}
        </Stack>
      )}
    </Paper>
  );
};

export default AdverseEventsSection;
