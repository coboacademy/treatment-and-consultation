import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Checkbox from '@/components/form/checkbox';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';
import { IPatientVaccination } from '@/interfaces/IPatientVaccination';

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

const AdverseEventForm = ({ patientId, visitId, vaccinations, onClose }: Props) => {
  const { t } = useTranslation();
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
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="patient_vaccination_id"
              label={t('patients.vaccination.doseRecord')}
              options={vaccinations.map((vaccination) => ({
                value: vaccination.id,
                label: `${vaccination.vaccine?.name ?? ''} — ${t('patients.vaccination.doseCell', {
                  dose_number: vaccination.dose_number,
                })}`,
              }))}
              clearable
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="severity"
              label={t('patients.vaccination.severity')}
              options={[
                { value: 'mild', label: t('patients.vaccination.severityMild') },
                { value: 'moderate', label: t('patients.vaccination.severityModerate') },
                { value: 'severe', label: t('patients.vaccination.severitySevere') },
              ]}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="reported" label={t('patients.vaccination.reported')} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="reaction"
              label={t('patients.vaccination.reaction')}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="action_taken" label={t('patients.vaccination.actionTaken')} />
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

export default AdverseEventForm;
