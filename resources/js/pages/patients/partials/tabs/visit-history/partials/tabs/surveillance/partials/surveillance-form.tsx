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
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { ISurveillance, ISurveillanceFormData } from '@/interfaces';
import { O2_OPTIONS } from '@/utils/constants';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  visitId: number;
  surveillance?: ISurveillance;
};

type VitalSignField = {
  name: 'systolic' | 'diastolic' | 'pulse' | 'temperature' | 'rr' | 'spo2';
  label: string;
  placeholder: string;
  min: number;
  max: number;
  step?: string;
  isRequired: boolean;
};

const VITAL_SIGN_FIELDS: VitalSignField[] = [
  {
    name: 'systolic',
    label: 'Systolic',
    placeholder: 'e.g. 120',
    min: 0,
    max: 300,
    isRequired: true,
  },
  {
    name: 'diastolic',
    label: 'Diastolic',
    placeholder: 'e.g. 80',
    min: 0,
    max: 200,
    isRequired: true,
  },
  {
    name: 'pulse',
    label: 'Pulse',
    placeholder: 'e.g. 72',
    min: 0,
    max: 300,
    isRequired: true,
  },
  {
    name: 'temperature',
    label: 'Temperature (°C)',
    placeholder: 'e.g. 37.0',
    min: 30,
    max: 45,
    step: '0.1',
    isRequired: true,
  },
  {
    name: 'rr',
    label: 'Respiratory Rate',
    placeholder: 'e.g. 18',
    min: 0,
    max: 100,
    isRequired: true,
  },
  {
    name: 'spo2',
    label: 'SpO₂ (%)',
    placeholder: 'e.g. 98',
    min: 0,
    max: 100,
    isRequired: false,
  },
];

const getDefaultSurveillanceValues = (
  surveillance?: ISurveillance,
): ISurveillanceFormData => ({
  systolic: surveillance?.systolic ?? null,
  diastolic: surveillance?.diastolic ?? null,
  pulse: surveillance?.pulse ?? null,
  temperature: surveillance?.temperature ?? null,
  rr: surveillance?.rr ?? null,
  spo2: surveillance?.spo2 ?? null,
  o2_supply: surveillance?.o2_supply ?? '',
  note: surveillance?.note ?? '',
});

const SurveillanceForm = ({ patientId, visitId, surveillance }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ISurveillanceFormData>({
    defaultValues: getDefaultSurveillanceValues(surveillance),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (surveillance) {
      router.put(
        route('patients.surveillance.update', [patientId, surveillance.id]),
        { ...data, visit_id: surveillance.visit_id },
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.surveillance.store', patientId),
      { ...data, visit_id: visitId },
      visitOptions,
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
          {VITAL_SIGN_FIELDS.map(
            ({ name, label, placeholder, min, max, step, isRequired }) => (
              <Grid key={name} size={{ md: 4 }}>
                <NumberInput
                  control={control}
                  name={name}
                  label={label}
                  placeholder={placeholder}
                  slotProps={{ htmlInput: { min, max, step } }}
                  rules={{
                    required: isRequired && 'This field is required',
                    min: { value: min, message: `Min ${min}` },
                    max: { value: max, message: `Max ${max}` },
                  }}
                />
              </Grid>
            ),
          )}
          <Grid size={{ md: 12 }}>
            <Autocomplete
              control={control}
              name="o2_supply"
              label="O₂ Supply"
              options={O2_OPTIONS}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="note"
              label="Note"
              placeholder="Enter any additional notes"
              rules={{
                maxLength: {
                  value: 1000,
                  message: 'Note must not exceed 1000 characters',
                },
              }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={() => closeModal()}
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
          {surveillance ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default SurveillanceForm;
