import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';

import DateInput from '@/components/forms/date';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IMedicationRoute } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import {
  COURSE_RELOAD_PROPS,
  type CourseDose,
  type DoseAction,
  type DoseFormData,
  type VaccineCourse,
} from '../types';

type Props = {
  patientId: number;
  course: VaccineCourse;
  dose: CourseDose;
  action: DoseAction;
  routes: Pick<IMedicationRoute, 'id' | 'name'>[];
};

const getDefaultDoseValues = (
  dose: CourseDose,
): DoseFormData => ({
  administered: dose.administered ?? '',
  route_id: dose.route_id,
  note: dose.note ?? '',
});

const DoseDialog = ({ patientId, course, dose, action, routes }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const isWaive = action === 'waive';
  const isWaivedDose = dose.status === 'waived';
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DoseFormData>({ defaultValues: getDefaultDoseValues(dose) });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      preserveScroll: true,
      preserveState: true,
      only: COURSE_RELOAD_PROPS,
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (action === 'edit') {
      router.patch(
        route('patients.vaccine-courses.doses.update', [
          patientId,
          course.id,
          dose.id,
        ]),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.patch(
      route('patients.vaccine-courses.update', [patientId, course.id]),
      { action, dose: dose.id, ...data },
      visitOptions,
    );
  });

  return (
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
        <Typography
          variant="h6"
          component="h3"
          sx={{ mb: 3, overflowWrap: 'anywhere' }}
        >
          {`${course.name} · Dose ${dose.number}`}
        </Typography>
        <Grid container spacing={3}>
          {isWaive && (
            <Grid size={12}>
              <Typography variant="body2">
                This dose will be marked as waived, not administered. This
                cannot be undone.
              </Typography>
            </Grid>
          )}
          {!isWaive && !isWaivedDose && (
            <>
              <Grid size={12}>
                <DateInput
                  control={control}
                  name="administered"
                  valueFormat="YYYY-MM-DD"
                  label="Administered Date"
                  rules={{ required: 'This field is required' }}
                />
              </Grid>
              <Grid size={12}>
                <Select
                  control={control}
                  name="route_id"
                  label="Administration Route"
                  options={routes.map(({ id, name }) => ({
                    value: id,
                    label: name,
                  }))}
                  clearable
                />
              </Grid>
            </>
          )}
          <Grid size={12}>
            <Textarea
              control={control}
              name="note"
              label="Note"
              slotProps={{ htmlInput: { maxLength: 2000 } }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={closeModal}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={isWaive ? undefined : <Save sx={{ fontSize: 16 }} />}
        >
          {isWaive ? 'Waive' : 'Save'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default DoseDialog;
