import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import Checkbox from '@/components/forms/checkbox';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { IVaccinationStatus, IVaccinationWorkflowVaccine } from '@/interfaces';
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
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, watch } = useForm<AdministerFormValues>({
    defaultValues: {
      vaccine_lot_id: vaccine.usable_lots[0]?.id ?? null,
      dose_number: status.next_dose_number ?? 1,
      administered_date: dayjs().format('YYYY-MM-DD'),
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
              name="vaccine_lot_id"
              label={'Vaccine lot'}
              options={vaccine.usable_lots.map((lot) => ({
                value: lot.id,
                label: `${lot.lot_number} — ${lot.remaining_quantity} ${'remaining'}`,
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
                {vaccine.usable_lots.find(
                  (lot) => lot.id === watch('vaccine_lot_id'),
                )?.expiry_date ?? '—'}
              </span>
            </Typography>
          </Grid>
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
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="use_package"
              label={
                vaccine.package_coverage
                  ? 'Use {{package}} ({{remaining}} remaining)'
                    .replace(
                      '{{package}}',
                      String(vaccine.package_coverage.package_name),
                    )
                    .replace(
                      '{{remaining}}',
                      String(vaccine.package_coverage.remaining_doses),
                    )
                  : 'No package coverage'
              }
              disabled={!vaccine.package_coverage}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="fee"
              label={'Dose fee'}
              type="number"
              disabled={usePackage}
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
          {'Administer dose'}
        </Button>
      </DialogActions>
    </Box>
  );
};
export default AdministerDoseForm;
