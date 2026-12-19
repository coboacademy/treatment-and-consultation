import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import DateInput from '@/components/form/date';
import Input from '@/components/form/input';
import Textarea from '@/components/form/textarea';
import { IVaccinationWorkflowVaccine, IVaccinationStatus } from '@/interfaces/IVaccination';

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

const ExternalDoseForm = ({ patientId, visitId, vaccine, status, onClose }: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<ExternalDoseFormValues>({
    defaultValues: {
      dose_number: status?.next_dose_number ?? 1,
      administered_date: new Date().toISOString().split('T')[0],
      source_facility: '',
      notes: '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    if (!vaccine) {
      toast(t('patients.vaccination.saveError'), {
        variant: 'error',
        description: t('patients.vaccination.selectVaccineFirst'),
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
            <Input
              control={control}
              name="dose_number"
              label={t('patients.vaccination.doseNumberLabel')}
              type="number"
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label={t('patients.vaccination.dateAdministeredLabel')}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input
              control={control}
              name="source_facility"
              label={t('patients.vaccination.sourceFacility')}
            />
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

export default ExternalDoseForm;
