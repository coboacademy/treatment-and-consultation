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

import Checkbox from '@/components/forms/checkbox';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IPatientVaccination,
  IVaccinationAdverseEventFormData,
} from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { getLabelOptions, SEVERITY_LABELS } from './status-labels';

type Props = {
  patientId: number;
  visitId: number;
  vaccinations: IPatientVaccination[];
};

const getDefaultAdverseEventValues = (
  vaccinations: IPatientVaccination[],
): IVaccinationAdverseEventFormData => ({
  patient_vaccination_id: vaccinations[0]?.id ?? null,
  reaction: '',
  severity: 'mild',
  action_taken: '',
  reported: false,
});

const AdverseEventForm = ({ patientId, visitId, vaccinations }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccinationAdverseEventFormData>({
    defaultValues: getDefaultAdverseEventValues(vaccinations),
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.adverse-events.store', {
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
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="patient_vaccination_id"
              label="Dose Record"
              options={vaccinations.map((vaccination) => ({
                value: vaccination.id,
                label: `${vaccination.vaccine?.name ?? ''} — Dose ${vaccination.dose_number}`,
              }))}
              clearable
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="severity"
              label="Severity"
              options={getLabelOptions(SEVERITY_LABELS)}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="reported" label="Reported" />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="reaction"
              label="Reaction"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="action_taken"
              label="Action taken"
            />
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

export default AdverseEventForm;
