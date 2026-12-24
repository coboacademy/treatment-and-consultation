import { Alert, Stack, Typography } from '@mui/material';

import { formatVaccinationDate } from '@/utils/format';

type Props = {
  dates: string[];
};

const StandardSchedule = ({ dates }: Props) => {
  if (dates.length === 0) {
    return (
      <Alert severity="warning">
        No standard schedule matches this patient’s age. Check the vaccine rules
        or choose Custom.
      </Alert>
    );
  }

  return (
    <Stack
      role="list"
      aria-label="Scheduled date"
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      {dates.map((date, index) => (
        <Stack
          role="listitem"
          key={index}
          direction="row"
          sx={{
            justifyContent: 'space-between',
            px: 2,
            py: 1.25,
            bgcolor: index % 2 ? 'background.paper' : 'action.hover',
          }}
        >
          <Typography variant="body2">{`Dose ${index + 1}`}</Typography>
          <Typography
            component="time"
            dateTime={date}
            variant="body2"
            sx={{ fontWeight: 600, color: 'info.dark' }}
          >
            {formatVaccinationDate(date)}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
};

export default StandardSchedule;
