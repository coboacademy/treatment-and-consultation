import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  InputAdornment,
  Typography,
} from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import {
  DOSAGE_FORMS,
  type IMedicine,
  type IMedicineFormData,
  type IUnit,
} from '@/interfaces';

type Props = {
  medicine?: IMedicine;
  units: Pick<IUnit, 'id' | 'name'>[];
};

const getDefaultMedicineValues = (medicine?: IMedicine): IMedicineFormData => ({
  name: medicine?.name ?? '',
  strength: medicine?.strength ?? '',
  dosage_form: medicine?.dosage_form ?? 'tablet',
  unit_id: medicine?.unit_id ?? null,
  unit_price: medicine?.unit_price ?? null,
  low_stock_at: medicine?.low_stock_at ?? null,
});

const MedicineForm = ({ medicine, units }: Props) => {
  const { closeModal } = useModal();
  const isUnitLocked = !!medicine?.has_stock_history && !!medicine.unit_id;
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IMedicineFormData>({
    defaultValues: getDefaultMedicineValues(medicine),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IMedicineFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (medicine) {
      router.put(
        route('medicines.update', medicine.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('medicines.store'), { ...data }, visitOptions);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Typography variant="h6" component="h3" sx={{ mb: 3 }}>
          General Information
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="name"
              label="Name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="strength"
              label="Strength"
              placeholder="e.g. 500 mg"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              disableClearable
              control={control}
              name="dosage_form"
              label="Dosage Form"
              options={DOSAGE_FORMS}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="unit_id"
              label="Unit"
              options={units.map((unit) => ({
                value: unit.id,
                label: unit.name,
              }))}
              rules={{ required: 'Please select unit' }}
              disabled={isUnitLocked}
              helperText={
                isUnitLocked
                  ? 'Cannot be changed because this medicine has stock history'
                  : undefined
              }
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="unit_price"
              label="Unit Price"
              rules={{ required: 'This field is required' }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="low_stock_at"
              label="Low Stock At"
              helperText="Leave empty for no low stock warning"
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
          {medicine ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MedicineForm;
