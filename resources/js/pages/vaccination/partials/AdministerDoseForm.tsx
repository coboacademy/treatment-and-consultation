import { Box, Button, DialogActions, DialogContent, Grid, Typography } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Checkbox from '@/components/form/checkbox';
import DateInput from '@/components/form/date';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';
import { IVaccinationStatus, IVaccinationWorkflowVaccine } from '@/interfaces/IVaccination';

type Props = {
  patientId: number;
  visitId: number;
  vaccine: IVaccinationWorkflowVaccine;
  seriesId: number;
  screeningId: number;
  status: IVaccinationStatus;
  onClose: () => void;
};

type AdministerFormValues = {
  vaccine_lot_id: number | null;
  dose_number: number | null;
  administered_date: string;
  fee: number | null;
  use_package: boolean;
  notes: string;
};

const AdministerDoseForm = ({
  patientId,
  visitId,
  vaccine,
  seriesId,
  screeningId,
  status,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, watch } = useForm<AdministerFormValues>({
    defaultValues: {
      vaccine_lot_id: vaccine.usable_lots[0]?.id ?? null,
      dose_number: status.next_dose_number ?? 1,
      administered_date: new Date().toISOString().split('T')[0],
      fee: 0,
      use_package: Boolean(vaccine.package_coverage),
      notes: '',
    },
  });

  const usePackage = watch('use_package');

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    router.post(
      `/vaccination/visits/${visitId}/patients/${patientId}/doses`,
      {
        vaccine_id: vaccine.id,
        series_id: seriesId,
        screening_id: screeningId,
        vaccine_lot_id: data.vaccine_lot_id,
        dose_number: data.dose_number,
        administered_date: data.administered_date,
        fee: data.use_package ? 0 : data.fee,
        use_package: data.use_package,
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
            <Select
              control={control}
              name="vaccine_lot_id"
              label={t('patients.vaccination.vaccineLot')}
              options={vaccine.usable_lots.map((lot) => ({
                value: lot.id,
                label: `${lot.lot_number} — ${lot.remaining_quantity} ${t('patients.vaccination.remaining')}`,
              }))}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Typography variant="caption" color="text.secondary">
              {t('patients.vaccination.lotExpiry')}:{' '}
              {vaccine.usable_lots.find((lot) => lot.id === watch('vaccine_lot_id'))?.expiry_date ?? '—'}
            </Typography>
          </Grid>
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
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="use_package"
              label={
                vaccine.package_coverage
                  ? t('patients.vaccination.usePackage', {
                    package: vaccine.package_coverage.package_name,
                    remaining: vaccine.package_coverage.remaining_doses,
                  })
                  : t('patients.vaccination.noPackage')
              }
              disabled={!vaccine.package_coverage}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="fee"
              label={t('patients.vaccination.doseFee')}
              type="number"
              disabled={usePackage}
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
          {t('patients.vaccination.administer')}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default AdministerDoseForm;
