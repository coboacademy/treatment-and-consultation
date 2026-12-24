import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';

import Input from '@/components/forms/input';
import { useModal } from '@/components/ui/modal';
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
};

const DoseDialog = ({ patientId, course, dose, action }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const isRecord = action === 'record';
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DoseFormData>({
    defaultValues: { administered: '', note: '' },
  });

  const onSubmit = handleSubmit((data) => {
    router.patch(
      route('patients.vaccine-courses.update', [patientId, course.id]),
      { action, dose: dose.id, ...data },
      {
        preserveScroll: true,
        preserveState: true,
        only: COURSE_RELOAD_PROPS,
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (serverErrors: Record<string, string>) =>
          setServerErrors(serverErrors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Stack sx={{ gap: 3 }}>
          {errors.root?.message && (
            <Alert severity="error">{errors.root.message}</Alert>
          )}
          <Typography
            sx={{ fontSize: 14, fontWeight: 500, overflowWrap: 'anywhere' }}
          >
            {`${course.name} · Dose ${dose.number}`}
          </Typography>
          {isRecord ? (
            <Input
              control={control}
              name="administered"
              type="date"
              label="Administered date"
              variant="outlined"
              rules={{ required: 'This field is required' }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          ) : (
            <Typography variant="body2">
              This dose will be marked as waived, not administered. This cannot
              be undone.
            </Typography>
          )}
          <Input
            multiline
            rows={4}
            control={control}
            name="note"
            variant="outlined"
            label="Note"
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={() => closeModal()}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={isRecord ? <Save sx={{ fontSize: 16 }} /> : undefined}
        >
          {isRecord ? 'Save' : 'Waive'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default DoseDialog;
