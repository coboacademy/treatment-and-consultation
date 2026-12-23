import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { text } from '@/utils/text';
import { useToast } from '@/components/ui/toast';
import Checkbox from '@/components/forms/checkbox';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { IPatientVaccination } from '@/interfaces';
type Props = {
  patientId: number;
  visitId: number;
  vaccinations: IPatientVaccination[];
  onClose: () => void;
};
type AdverseEventFormValues = {
  patient_vaccination_id: number | null;
  reaction: string;
  severity: 'mild' | 'moderate' | 'severe';
  action_taken: string;
  reported: boolean;
};
const AdverseEventForm = ({
  patientId,
  visitId,
  vaccinations,
  onClose,
}: Props) => {
  const t = text;
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<AdverseEventFormValues>({
    defaultValues: {
      patient_vaccination_id: vaccinations[0]?.id ?? null,
      reaction: '',
      severity: 'mild',
      action_taken: '',
      reported: false,
    },
  });
  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    router.post(
      `/vaccination/visits/${visitId}/patients/${patientId}/adverse-events`,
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
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="patient_vaccination_id"
              label={t('patients.vaccination.doseRecord')}
              options={vaccinations.map((vaccination) => ({
                value: vaccination.id,
                label: `${vaccination.vaccine?.name ?? ''} — ${'Dose {{dose_number}}'.replace('{{dose_number}}', String(vaccination.dose_number))}`,
              }))}
              clearable
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="severity"
              label={'Severity'}
              options={[
                { value: 'mild', label: 'Mild' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'severe', label: 'Severe' },
              ]}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="reported" label={'Reported'} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="reaction"
              label={'Reaction'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="action_taken"
              label={'Action taken'}
            />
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
export default AdverseEventForm;
