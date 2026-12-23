import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';

type Props = {
  patientId: number;
  visitId: number;
  onClose: () => void;
};

type OutcomeFormValues = {
  outcome: 'no_dose' | 'deferred' | 'referred' | 'completed';
  fee: number | null;
  reason: string;
  notes: string;
};

const OutcomeForm = ({ patientId, visitId, onClose }: Props) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<OutcomeFormValues>({
    defaultValues: {
      outcome: 'no_dose',
      fee: 0,
      reason: '',
      notes: '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    router.post(
      `/vaccination/visits/${visitId}/patients/${patientId}/outcome`,
      data,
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
            <Select
              control={control}
              name="outcome"
              label={'Outcome'}
              options={[
                { value: 'no_dose', label: 'No dose given' },
                { value: 'deferred', label: 'Deferred' },
                { value: 'referred', label: 'Referred' },
                { value: 'completed', label: 'Completed' },
              ]}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="fee"
              label={'Outcome fee'}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input control={control} name="reason" label={'Reason'} />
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

export default OutcomeForm;
