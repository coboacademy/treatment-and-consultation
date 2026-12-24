import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Close, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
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
      maxWidth="md"
      onClose={isProcessing ? undefined : onClose}
      aria-labelledby="course-dialog-title"
    >
      <DialogTitle
        id="course-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pr: 1,
        }}
      >
        Add Vaccine
        <IconButton
          disabled={isProcessing}
          onClick={onClose}
          aria-label="Close"
        >
          <Close sx={{ fontSize: 18 }} />
        </IconButton>
      </DialogTitle>
      <Box
        component="form"
        onSubmit={onSubmit}
        noValidate
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        <DialogContent dividers>
          {errors.root?.message && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {errors.root.message}
            </Alert>
          )}
          <Typography variant="h6" component="h3" sx={{ mb: 3 }}>
            Vaccine Information
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Select
                control={control}
                name="vaccine_id"
                label="Vaccine Name"
                rules={{ required: 'This field is required' }}
                options={vaccines.map(({ id, name }) => ({
                  value: id,
                  label: name,
                }))}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Input
                control={control}
                name="route"
                label="Route of Administration"
                slotProps={{ htmlInput: { maxLength: 50 } }}
              />
            </Grid>
            {vaccines.length === 0 && (
              <Grid size={12}>
                <Alert severity="info">
                  Add a vaccine in Vaccines before creating a schedule.
                </Alert>
              </Grid>
            )}
          </Grid>
          <Typography variant="h6" component="h3" sx={{ my: 3 }}>
            Schedule
          </Typography>
          <Grid container spacing={3}>
            <Grid size={12}>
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
                  '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                  },
                }}
              >
                <ToggleButton value="standard">Standard</ToggleButton>
                <ToggleButton value="custom">Custom</ToggleButton>
              </ToggleButtonGroup>
            </Grid>
            {isStandard ? (
              <Grid size={12}>
                {selected ? (
                  <StandardSchedule dates={selected.dates} />
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Select a vaccine to see its scheduled dates.
                  </Typography>
                )}
              </Grid>
            ) : (
              <CustomSchedule control={control} />
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            type="button"
            variant="outlined"
            color="secondary"
            disabled={isProcessing}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isProcessing || !canSubmit}
            startIcon={<Save sx={{ fontSize: 16 }} />}
          >
            Create
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default CourseDialog;
