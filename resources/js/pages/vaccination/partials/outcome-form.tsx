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
import { useForm } from 'react-hook-form';

import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IVaccinationOutcomeFormData } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { getLabelOptions, OUTCOME_LABELS } from './status-labels';

type Props = {
  patientId: number;
  visitId: number;
};

const getDefaultOutcomeValues = (): IVaccinationOutcomeFormData => ({
  outcome: 'no_dose',
  fee: 0,
  reason: '',
  notes: '',
});

const OutcomeForm = ({ patientId, visitId }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccinationOutcomeFormData>({
    defaultValues: getDefaultOutcomeValues(),
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.outcome.store', {
        visit: visitId,
        patient: patientId,
      }),
      { ...data },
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
            <Select
              control={control}
              name="outcome"
              label="Outcome"
              options={getLabelOptions(OUTCOME_LABELS)}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput control={control} name="fee" label="Outcome fee" />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input control={control} name="reason" label="Reason" />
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

export default OutcomeForm;
