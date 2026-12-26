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
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import DateTimeField from '@/components/forms/date-time';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IMedicationOrder,
  IMedicationOrderFormData,
  IMedicationRoute,
  IMedicineOption,
} from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  visitId: number;
  medicines: IMedicineOption[];
  routes: Pick<IMedicationRoute, 'id' | 'name'>[];
  order?: IMedicationOrder;
};

const INTERVAL_OPTIONS = [
  { value: 'QD', label: 'QD (once daily)' },
  { value: 'BID', label: 'BID (twice daily)' },
  { value: 'TID', label: 'TID (three times daily)' },
  { value: 'QID', label: 'QID (four times daily)' },
  { value: 'QHS', label: 'QHS (at bedtime)' },
  { value: 'PRN', label: 'PRN (as needed)' },
];

const STARTS_AT_VALUE_FORMAT = 'YYYY-MM-DDTHH:mm';

const getDefaultMedicationOrderValues = (
  order?: IMedicationOrder,
): IMedicationOrderFormData => ({
  medicine_id: order?.medicine?.id ?? null,
  route_id: order?.route?.id ?? null,
  dosage: order?.dosage ?? null,
  unit: order?.unit ?? '',
  interval: order?.interval ?? '',
  duration: order?.duration ?? null,
  starts_at: dayjs(order?.starts_at ?? undefined).format(STARTS_AT_VALUE_FORMAT),
  notes: order?.notes ?? '',
});

const MarForm = ({ patientId, visitId, medicines, routes, order }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IMedicationOrderFormData>({
    defaultValues: getDefaultMedicationOrderValues(order),
  });

  const onSubmit = handleSubmit((data) => {
    const payload = { ...data, visit_id: visitId };
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) =>
        setServerErrors(errors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (order) {
      router.put(
        route('patients.medications.update', [patientId, order.id]),
        payload,
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.medications.store', patientId),
      payload,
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
          <Grid size={{ md: 6 }}>
            <Autocomplete
              label="Medicine"
              control={control}
              name="medicine_id"
              options={medicines.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              label="Route"
              control={control}
              name="route_id"
              options={routes.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              label="Interval"
              control={control}
              name="interval"
              options={INTERVAL_OPTIONS}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              label="Dosage"
              control={control}
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
              placeholder="e.g. 1"
              name="dosage"
              rules={{
                required: 'This field is required',
                min: {
                  value: 0,
                  message: 'Min 0',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              label="Unit"
              control={control}
              placeholder="e.g. tablet"
              name="unit"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              label="Duration (days)"
              control={control}
              slotProps={{ htmlInput: { min: 1, max: 365 } }}
              placeholder="e.g. 5"
              name="duration"
              rules={{
                required: 'This field is required',
                min: {
                  value: 1,
                  message: 'Min 1',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateTimeField
              label="Starts At"
              control={control}
              name="starts_at"
              valueFormat={STARTS_AT_VALUE_FORMAT}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              label="Notes"
              control={control}
              name="notes"
              placeholder="Enter any additional notes"
              rows={3}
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
          {order ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MarForm;
