import { useState } from 'react';
import { router } from '@inertiajs/react';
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
import { formatDate } from '@/utils/format';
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
        onError: (errors: Record<string, string>) =>
          setServerErrors(errors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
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
            <Select
              control={control}
              name="vaccine_lot_id"
              label="Vaccine lot"
              options={vaccine.usable_lots.map((lot) => ({
                value: lot.id,
                label: `${lot.lot_number} — ${lot.remaining_quantity} remaining`,
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'flex', gap: 0.5 }}
            >
              <span>Expiry:</span>
              <span>
                {selectedLot ? formatDate(selectedLot.expiry_date) : '—'}
              </span>
            </Typography>
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="dose_number"
              label="Dose number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label="Date administered"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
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
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="fee"
              label="Dose fee"
              disabled={usePackage}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label="Notes" />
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
        <Button type="submit" disabled={isProcessing} variant="contained">
          Administer dose
        </Button>
      </DialogActions>
    </Box>
  );
};

export default AdministerDoseForm;
