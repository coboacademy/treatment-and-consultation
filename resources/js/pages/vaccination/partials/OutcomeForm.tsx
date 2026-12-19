import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';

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
  const { t } = useTranslation();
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
          toast(t('patients.vaccination.saveError'), {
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
              label={t('patients.vaccination.outcome')}
              options={[
                { value: 'no_dose', label: t('patients.vaccination.outcomeNoDose') },
                { value: 'deferred', label: t('patients.vaccination.outcomeDeferred') },
                { value: 'referred', label: t('patients.vaccination.outcomeReferred') },
                { value: 'completed', label: t('patients.vaccination.outcomeCompleted') },
              ]}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="fee"
              label={t('patients.vaccination.outcomeFee')}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input control={control} name="reason" label={t('patients.vaccination.reason')} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label={t('patients.shared.form.notes')} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default OutcomeForm;
