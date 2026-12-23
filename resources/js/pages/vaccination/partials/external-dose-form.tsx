import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { IVaccinationWorkflowVaccine, IVaccinationStatus } from '@/interfaces';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccine: IVaccinationWorkflowVaccine | null;
  status: IVaccinationStatus | null;
  onClose: () => void;
};

type ExternalDoseFormValues = {
  dose_number: number | null;
  administered_date: string;
  source_facility: string;
  notes: string;
};

const ExternalDoseForm = ({
  patientId,
  visitId,
  vaccine,
  status,
  onClose,
}: Props) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<ExternalDoseFormValues>({
    defaultValues: {
      dose_number: status?.next_dose_number ?? 1,
      administered_date: dayjs().format('YYYY-MM-DD'),
      source_facility: '',
      notes: '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    if (!vaccine) {
      toast('Unable to save vaccination', {
        variant: 'error',
        description: 'Select a vaccine first.',
      });
      return;
    }

    setIsProcessing(true);
    router.post(
      `/vaccination/patients/${patientId}/external-dose`,
      {
        vaccine_id: vaccine.id,
        visit_id: visitId,
        dose_number: data.dose_number,
        administered_date: data.administered_date,
        source_facility: data.source_facility,
        notes: data.notes,
      },
      {
        onSuccess: () => onClose(),
        onError: (errors) => {
          toast('Unable to save vaccination', {
            variant: 'error',
            description: Object.values(errors)[0] as string,
          });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="dose_number"
              label={'Dose number'}
              type="number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label={'Date administered'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input
              control={control}
              name="source_facility"
              label={'Source facility'}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label={'Notes'} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" color="secondary" onClick={onClose}>
          {'Cancel'}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {'Save'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ExternalDoseForm;
