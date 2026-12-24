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

import Checkbox from '@/components/forms/checkbox';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IVaccinationScreeningFormData } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { getLabelOptions, SCREENING_OUTCOME_LABELS } from './status-labels';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccineId: number;
};

const getDefaultScreeningValues = (): IVaccinationScreeningFormData => ({
  responses: {
    fever: false,
    allergy: false,
    immunocompromised: false,
    pregnancy: false,
    previous_reaction: false,
  },
  consent_given: true,
  eligible: true,
  outcome: 'eligible',
  reason: '',
});

const ScreeningForm = ({ patientId, visitId, vaccineId }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccinationScreeningFormData>({
    defaultValues: getDefaultScreeningValues(),
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.screenings.store', patientId),
      { ...data, vaccine_id: vaccineId, visit_id: visitId },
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
        <Typography variant="subtitle2" sx={{ mb: 2 }}>
          Pre-vaccination screening
        </Typography>
        <Grid container spacing={1} sx={{ mb: 3 }}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="responses.fever" label="Fever" />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="responses.allergy"
              label="Allergy"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="responses.immunocompromised"
              label="Immunocompromised"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="responses.pregnancy"
              label="Pregnancy"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="responses.previous_reaction"
              label="Previous vaccine reaction"
            />
          </Grid>
        </Grid>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="eligible" label="Eligible" />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="consent_given"
              label="Consent given"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="outcome"
              label="Screening outcome"
              options={getLabelOptions(SCREENING_OUTCOME_LABELS)}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="reason" label="Reason" />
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

export default ScreeningForm;
