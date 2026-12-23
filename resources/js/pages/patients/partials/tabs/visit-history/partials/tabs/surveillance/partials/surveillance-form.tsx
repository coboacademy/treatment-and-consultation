import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { router } from '@inertiajs/react';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { type ISurveillance, type ISurveillanceFormData } from '@/interfaces';
import { useToast } from '@/components/ui/toast';
import Autocomplete from '@/components/forms/autocomplete';
import { O2_OPTIONS } from '@/utils/constants';

type Props = {
  patientId: number;
  surveillance?: ISurveillance;
  defaultVisitId?: number | null;
  viewOnly?: boolean;
  onClose: () => void;
};
const SurveillanceForm = ({
  patientId,
  surveillance,
  defaultVisitId,
  viewOnly,
  onClose,
}: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const { control, handleSubmit } = useForm<ISurveillanceFormData>({
    defaultValues: {
      visit_id: surveillance?.visit_id ?? defaultVisitId ?? undefined,
      systolic: surveillance?.systolic ?? null,
      diastolic: surveillance?.diastolic ?? null,
      pulse: surveillance?.pulse ?? null,
      temperature: surveillance?.temperature ?? null,
      rr: surveillance?.rr ?? null,
      spo2: surveillance?.spo2 ?? null,
      o2_supply: surveillance?.o2_supply ?? '',
      note: surveillance?.note ?? '',
    },
  });
  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    const options = {
      onSuccess: () => {
        onClose();
      },
      onError: (errors: Record<string, string>) => {
        const msg =
          Object.values(errors).join(', ') ||
          'Unable to save surveillance record.';
        toast(msg, { variant: 'error' });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (surveillance) {
      router.put(
        route('patients.surveillance.update', [patientId, surveillance.id]),
        { ...data, visit_id: surveillance.visit_id },
        options,
      );
    } else {
      router.post(
        route('patients.surveillance.store', patientId),
        { ...data },
        options,
      );
    }
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="systolic"
              label="Systolic"
              type="number"
              placeholder="e.g. 120"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 0, max: 300 } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 0,
                  message: 'Min 0',
                },
                max: {
                  value: 300,
                  message: 'Max 300',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="diastolic"
              label="Diastolic"
              type="number"
              placeholder="e.g. 80"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 0, max: 200 } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 0,
                  message: 'Min 0',
                },
                max: {
                  value: 200,
                  message: 'Max 200',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="pulse"
              label="Pulse"
              type="number"
              placeholder="e.g. 72"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 0, max: 300 } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 0,
                  message: 'Min 0',
                },
                max: {
                  value: 300,
                  message: 'Max 300',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="temperature"
              label="Temperature (°C)"
              type="number"
              placeholder="e.g. 37.0"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 30, max: 45, step: '0.1' } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 30,
                  message: 'Min 30',
                },
                max: {
                  value: 45,
                  message: 'Max 45',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="rr"
              label="Respiratory Rate"
              type="number"
              placeholder="e.g. 18"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 0,
                  message: 'Min 0',
                },
                max: {
                  value: 100,
                  message: 'Max 100',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="spo2"
              label="SpO₂ (%)"
              type="number"
              placeholder="e.g. 98"
              disabled={viewOnly}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
              rules={{
                min: {
                  value: 0,
                  message: 'Min 0',
                },
                max: {
                  value: 100,
                  message: 'Max 100',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Autocomplete
              control={control}
              name="o2_supply"
              label="O₂ Supply"
              options={O2_OPTIONS.map((option) => ({
                ...option,
                label: option.label,
              }))}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="note"
              label="Note"
              placeholder="Enter any additional notes"
              disabled={viewOnly}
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
          variant="outlined"
          color="secondary"
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isProcessing}
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {surveillance ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default SurveillanceForm;
