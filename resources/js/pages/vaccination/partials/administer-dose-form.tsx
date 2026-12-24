import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useForm, useWatch } from 'react-hook-form';

import Checkbox from '@/components/forms/checkbox';
import DateInput from '@/components/forms/date';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IAdministerVaccinationFormData,
  IVaccinationWorkflowVaccine,
} from '@/interfaces';
import { formatVaccinationDate } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  visitId: number;
  vaccine: IVaccinationWorkflowVaccine;
  seriesId: number;
  screeningId: number;
};

const getDefaultDoseValues = (
  vaccine: IVaccinationWorkflowVaccine,
): IAdministerVaccinationFormData => ({
  vaccine_lot_id: vaccine.usable_lots[0]?.id ?? null,
  dose_number: vaccine.status.next_dose_number ?? 1,
  administered_date: dayjs().format('YYYY-MM-DD'),
  fee: 0,
  use_package: Boolean(vaccine.package_coverage),
  notes: '',
});

const AdministerDoseForm = ({
  patientId,
  visitId,
  vaccine,
  seriesId,
  screeningId,
}: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IAdministerVaccinationFormData>({
    defaultValues: getDefaultDoseValues(vaccine),
  });
  const [usePackage, selectedLotId] = useWatch({
    control,
    name: ['use_package', 'vaccine_lot_id'],
  });
  const selectedLot = vaccine.usable_lots.find(
    (lot) => lot.id === selectedLotId,
  );
  const coverage = vaccine.package_coverage;

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.doses.store', { visit: visitId, patient: patientId }),
      {
        ...data,
        vaccine_id: vaccine.id,
        series_id: seriesId,
        screening_id: screeningId,
        fee: data.use_package ? 0 : data.fee,
      },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (serverErrors: Record<string, string>) =>
          setServerErrors(serverErrors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Typography variant="h6" component="h3" sx={{ mb: 3 }}>
          Dose Information
        </Typography>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Select
              control={control}
              name="vaccine_lot_id"
              label="Vaccine Lot"
              options={vaccine.usable_lots.map((lot) => ({
                value: lot.id,
                label: `${lot.lot_number} — ${lot.remaining_quantity} remaining`,
              }))}
              helperText={`Expiry: ${selectedLot ? formatVaccinationDate(selectedLot.expiry_date) : '—'}`}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <NumberInput
              control={control}
              name="dose_number"
              label="Dose Number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label="Date Administered"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <Textarea control={control} name="notes" label="Notes" />
          </Grid>
        </Grid>
        <Typography variant="h6" component="h3" sx={{ my: 3 }}>
          Payment
        </Typography>
        <Grid container spacing={3} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Checkbox
              control={control}
              name="use_package"
              label={
                coverage
                  ? `Use ${coverage.package_name} (${coverage.remaining_doses} remaining)`
                  : 'No package coverage'
              }
              disabled={!coverage}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <NumberInput
              control={control}
              name="fee"
              label="Dose Fee"
              disabled={usePackage}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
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
          Administer dose
        </Button>
      </DialogActions>
    </Box>
  );
};

export default AdministerDoseForm;
