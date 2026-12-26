import type { ReactNode } from 'react';
import { Box, FormHelperText, Stack, Typography } from '@mui/material';
import { DateCalendar, StaticTimePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { useController, type Control } from 'react-hook-form';

import type { IAppointmentFormData } from '@/interfaces';
import { formatDate } from '@/utils/format';

type Props = {
  control: Control<IAppointmentFormData>;
  today: string;
  readOnly: boolean;
};

type PickerFrameProps = {
  error?: string;
  children: ReactNode;
};

const parseTime = (time: string) => dayjs(`2000-01-01T${time}`);

const formatDateTime = (date: string, time: string) => {
  if (!date) {
    return 'No date selected';
  }

  const formattedDate = formatDate(date);

  return time
    ? `${formattedDate} at ${parseTime(time).format('hh:mm A')}`
    : formattedDate;
};

const PickerFrame = ({ error, children }: PickerFrameProps) => (
  <Box>
    <Box
      sx={{
        borderRadius: 1,
        outline: error ? 2 : 0,
        outlineColor: 'error.main',
      }}
    >
      {children}
    </Box>
    {error && <FormHelperText error>{error}</FormHelperText>}
  </Box>
);

const AppointmentDateTime = ({ control, today, readOnly }: Props) => {
  const { field: dateField, fieldState: dateState } = useController({
    control,
    name: 'appointment_date',
    rules: { required: readOnly ? false : 'Please select a date' },
  });
  const { field: timeField, fieldState: timeState } = useController({
    control,
    name: 'appointment_time',
    rules: { required: readOnly ? false : 'Please select a time' },
  });

  return (
    <>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{ alignItems: 'center', gap: 2 }}
      >
        <PickerFrame error={dateState.error?.message}>
          <DateCalendar
            value={dateField.value ? dayjs(dateField.value) : null}
            onChange={(date) =>
              dateField.onChange(date ? date.format('YYYY-MM-DD') : '')
            }
            minDate={readOnly ? undefined : dayjs(today)}
            readOnly={readOnly}
            sx={{ mx: 0 }}
          />
        </PickerFrame>
        <PickerFrame error={timeState.error?.message}>
          <StaticTimePicker
            value={timeField.value ? parseTime(timeField.value) : null}
            onChange={(time) =>
              timeField.onChange(time ? time.format('HH:mm') : '')
            }
            readOnly={readOnly}
            orientation="landscape"
            slotProps={{
              actionBar: { actions: [] },
              layout: { sx: { width: 'auto', maxWidth: 'fit-content' } },
            }}
          />
        </PickerFrame>
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {formatDateTime(dateField.value, timeField.value)}
      </Typography>
    </>
  );
};

export default AppointmentDateTime;
