import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Close } from '@mui/icons-material';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';

import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import { setServerErrors } from '@/utils/server-errors';

import CustomSchedule from './partials/custom-schedule';
import StandardSchedule from './partials/standard-schedule';
import {
  COURSE_RELOAD_PROPS,
  type CourseFormData,
  type ScheduleType,
  type VaccineOption,
} from './types';

type Props = {
  patientId: number;
  vaccines: VaccineOption[];
  onClose: () => void;
};

const getDefaultCourseValues = (): CourseFormData => ({
  vaccine_id: '',
  route: '',
  dates: [{ date: '' }],
});

const CourseDialog = ({ patientId, vaccines, onClose }: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [scheduleType, setScheduleType] = useState<ScheduleType>('standard');
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CourseFormData>({ defaultValues: getDefaultCourseValues() });
  const vaccineId = useWatch({ control, name: 'vaccine_id' });
  const selected = vaccines.find(({ id }) => id === vaccineId);
  const isStandard = scheduleType === 'standard';
  const canSubmit =
    !!selected && (!isStandard || selected.dates.length > 0);

  const handleScheduleTypeChange = (value: ScheduleType | null) => {
    if (!value) {
      return;
    }

    setScheduleType(value);
    clearErrors('root');
  };

  const onSubmit = handleSubmit((data) => {
    if (isProcessing || !canSubmit) {
      return;
    }

    router.post(
      route('patients.vaccine-courses.store', patientId),
      {
        vaccine_id: data.vaccine_id,
        schedule_type: scheduleType,
        route: data.route,
        dates: isStandard
          ? selected.dates
          : data.dates.map(({ date }) => date),
      },
      {
        preserveScroll: true,
        preserveState: true,
        only: COURSE_RELOAD_PROPS,
        onStart: () => setIsProcessing(true),
        onSuccess: () => onClose(),
        onError: ({ dates, ...fieldErrors }: Record<string, string>) => {
          setServerErrors(fieldErrors, data, setError);

          if (dates) {
            setError('root', { type: 'server', message: dates });
          }
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={isProcessing ? undefined : onClose}
      aria-labelledby="course-dialog-title"
    >
      <DialogTitle
        id="course-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        Add Vaccine
        <IconButton
          disabled={isProcessing}
          onClick={onClose}
          aria-label="Close"
          size="small"
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack
          id="course-form"
          component="form"
          noValidate
          onSubmit={onSubmit}
          sx={{ gap: 3 }}
        >
          {errors.root?.message && (
            <Alert severity="error">{errors.root.message}</Alert>
          )}
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={scheduleType}
            aria-label="Schedule type"
            onChange={(_, value: ScheduleType | null) =>
              handleScheduleTypeChange(value)
            }
            sx={{
              '& .MuiToggleButton-root': { textTransform: 'none' },
              '& .Mui-selected, & .Mui-selected:hover': {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
              },
            }}
          >
            <ToggleButton value="standard">Standard</ToggleButton>
            <ToggleButton value="custom">Custom</ToggleButton>
          </ToggleButtonGroup>
          <Select
            control={control}
            name="vaccine_id"
            variant="outlined"
            label="Vaccine name"
            rules={{ required: 'This field is required' }}
            options={vaccines.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
          />
          {vaccines.length === 0 && (
            <Alert severity="info">
              Add a vaccine in Vaccines before creating a schedule.
            </Alert>
          )}
          <Input
            control={control}
            name="route"
            variant="outlined"
            label="Route of administration"
            slotProps={{ htmlInput: { maxLength: 50 } }}
          />
          {isStandard && selected && (
            <StandardSchedule dates={selected.dates} />
          )}
          {!isStandard && <CustomSchedule control={control} />}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          variant="outlined"
          color="secondary"
          disabled={isProcessing}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="course-form"
          variant="contained"
          disabled={isProcessing || !canSubmit}
        >
          Add Vaccine
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CourseDialog;
