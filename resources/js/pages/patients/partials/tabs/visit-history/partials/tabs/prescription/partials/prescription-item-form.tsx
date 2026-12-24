import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import type {
  IMedicationRoute,
  IMedicineOption,
  IOption,
  IPrescriptionItemFormData,
} from '@/interfaces';

import { DOSE_SLOTS } from './dose-slots';

type Props = {
  item?: IPrescriptionItemFormData;
  medicines: IMedicineOption[];
  routes: Pick<IMedicationRoute, 'id' | 'name'>[];
  instructions: IOption<number>[];
  onSave: (item: IPrescriptionItemFormData) => void;
};

type PrescriptionItemFormValues = Omit<
  IPrescriptionItemFormData,
  'medicine' | 'unit' | 'instruction'
> & {
  medicine: number | '';
  instruction: number | null;
};

const toNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const getDefaultPrescriptionItemValues = (
  item?: IPrescriptionItemFormData,
): PrescriptionItemFormValues => ({
  route_id: null,
  notes: null,
  quantity: null,
  morning: null,
  afternoon: null,
  evening: null,
  night: null,
  numberOfDay: null,
  ...item,
  medicine: item?.medicine?.id ?? '',
  instruction: item?.instruction?.value ?? null,
});

const PrescriptionItemForm = ({
  item,
  medicines,
  routes,
  instructions,
  onSave,
}: Props) => {
  const { closeModal } = useModal();
  const { control, handleSubmit, setValue, setError } =
    useForm<PrescriptionItemFormValues>({
      defaultValues: getDefaultPrescriptionItemValues(item),
    });
  const medicineId = useWatch({ control, name: 'medicine' });
  const selectedMedicine = medicines.find(({ id }) => id === medicineId);

  const onSubmit = handleSubmit((values) => {
    const medicine = medicines.find((option) => option.id === values.medicine);
    const instruction =
      instructions.find((opt) => opt.value === values.instruction) ?? null;

    if (!medicine) {
      return;
    }

    const hasDose = DOSE_SLOTS.some(
      ({ name }) => (toNullableNumber(values[name]) ?? 0) > 0,
    );

    if (!hasDose) {
      setError('morning', { message: 'Enter at least one positive dose.' });

      return;
    }

    onSave({
      ...values,
      medicine,
      unit: medicine.unit ?? { id: 0, name: '' },
      instruction,
      quantity: toNullableNumber(values.quantity),
      morning: toNullableNumber(values.morning),
      afternoon: toNullableNumber(values.afternoon),
      evening: toNullableNumber(values.evening),
      night: toNullableNumber(values.night),
      numberOfDay: toNullableNumber(values.numberOfDay),
    });
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="medicine"
              label="Medicine"
              onChange={() =>
                DOSE_SLOTS.forEach(({ name }) => setValue(name, null))
              }
              options={medicines.map((medicine) => ({
                label: medicine.name,
                value: medicine.id,
              }))}
              rules={{ required: 'Medicine is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="route_id"
              label="Route"
              options={routes.map((route) => ({
                value: route.id,
                label: route.name,
              }))}
              rules={{ required: 'Route is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="quantity"
              label="Quantity"
              rules={{
                required: 'Quantity is required',
                min: {
                  value: 1,
                  message: 'Min 1',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              Unit
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {selectedMedicine?.unit?.name || '—'}
            </Typography>
          </Grid>
          {DOSE_SLOTS.map(({ name, label }) => (
            <Grid key={name} size={{ md: 6 }}>
              <NumberInput control={control} name={name} label={label} />
            </Grid>
          ))}
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="numberOfDay"
              label="Number of Days"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="instruction"
              label="Instruction"
              options={instructions}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input control={control} name="notes" label="Notes" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={() => closeModal()}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {item ? 'Save' : 'Add'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PrescriptionItemForm;
