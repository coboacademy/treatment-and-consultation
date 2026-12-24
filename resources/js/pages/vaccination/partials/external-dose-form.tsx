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
} from '@mui/material';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';

import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IExternalVaccinationFormData,
  IVaccinationWorkflowVaccine,
} from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccine: IVaccinationWorkflowVaccine;
};

const getDefaultExternalDoseValues = (
  vaccine: IVaccinationWorkflowVaccine,
): IExternalVaccinationFormData => ({
  dose_number: vaccine.status.next_dose_number ?? 1,
  administered_date: dayjs().format('YYYY-MM-DD'),
  source_facility: '',
  notes: '',
});

const ExternalDoseForm = ({ patientId, visitId, vaccine }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IExternalVaccinationFormData>({
    defaultValues: getDefaultExternalDoseValues(vaccine),
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.external-doses.store', patientId),
      { ...data, vaccine_id: vaccine.id, visit_id: visitId },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) =>
          setServerErrors(errors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="dose_number"
              label="Dose number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label="Date administered"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input
              control={control}
              name="source_facility"
              label="Source facility"
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label="Notes" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          Save
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ExternalDoseForm;
