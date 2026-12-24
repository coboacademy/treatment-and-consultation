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
} from '@mui/material';
import { useForm } from 'react-hook-form';

import Checkbox from '@/components/forms/checkbox';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IVaccine, IVaccineLot, IVaccineLotFormData } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  lot?: IVaccineLot;
  vaccines: Pick<IVaccine, 'id' | 'name'>[];
};

const getDefaultVaccineLotValues = (
  lot?: IVaccineLot,
): IVaccineLotFormData => ({
  vaccine_id: lot?.vaccine?.id ?? null,
  lot_number: lot?.lot_number ?? '',
  expiry_date: lot?.expiry_date ?? '',
  received_quantity: lot?.received_quantity ?? null,
  unit_cost: lot?.unit_cost ?? null,
  received_at: lot?.received_at ?? '',
  is_active: lot?.is_active ?? true,
  notes: lot?.notes ?? '',
});

const VaccineLotForm = ({ lot, vaccines }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccineLotFormData>({
    defaultValues: getDefaultVaccineLotValues(lot),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) =>
        setServerErrors(errors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (lot) {
      router.put(
        route('vaccination.inventory.update', lot.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(
      route('vaccination.inventory.store'),
      { ...data },
      visitOptions,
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
              name="vaccine_id"
              label="Vaccine"
              options={vaccines.map((vaccine) => ({
                value: vaccine.id,
                label: vaccine.name,
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="lot_number"
              label="Lot number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="expiry_date"
              label="Expiry date"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="received_quantity"
              label="Received"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput control={control} name="unit_cost" label="Unit cost" />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="received_at"
              label="Received date"
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Checkbox control={control} name="is_active" label="Active" />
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
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {lot ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccineLotForm;
