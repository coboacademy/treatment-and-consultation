import { Save } from '@mui/icons-material';
import { useForm, useWatch } from 'react-hook-form';
import {
  Box,
  DialogActions,
  DialogContent,
  Grid,
  Button,
  Typography,
} from '@mui/material';

import { type IPrescriptionItemFormData, type IOption } from '@/interfaces';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Autocomplete from '@/components/forms/autocomplete';
import { useModal } from '@/components/ui/modal';

type Props = {
  onSave: (data: IPrescriptionItemFormData) => void;
  onClose: () => void;
  medicines: {
    id: number;
    name: string;
    unit?: {
      id: number;
      name: string;
    } | null;
  }[];
  routes: {
    id: number;
    name: string;
  }[];
  instructions: IOption<number>[];
  defaultValues?: IPrescriptionItemFormData;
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
const PrescriptionItemForm = ({
  onSave,
  medicines,
  routes,
  instructions,
  defaultValues,
}: Props) => {
  const { closeModal } = useModal();
  const { control, handleSubmit, setValue, setError } =
    useForm<PrescriptionItemFormValues>({
      defaultValues: defaultValues
        ? {
          ...defaultValues,
          medicine: defaultValues.medicine?.id ?? '',
          instruction: defaultValues.instruction?.value ?? null,
        }
        : {
          medicine: '',
          route_id: null,
          notes: null,
          quantity: null,
          morning: null,
          afternoon: null,
          evening: null,
          night: null,
          numberOfDay: null,
          instruction: null,
        },
    });
  const medicineId = useWatch({ control, name: 'medicine' });
  const selectedMedicine = medicines.find(({ id }) => id === medicineId);

  const onSubmit = (values: PrescriptionItemFormValues) => {
    const medicine = medicines.find((option) => option.id === values.medicine);
    const instruction =
      instructions.find((opt) => opt.value === values.instruction) ?? null;

    if (!medicine) {
      return;
    }

    const doses = [values.morning, values.afternoon, values.evening, values.night];

    if (!doses.some((dose) => (toNullableNumber(dose) ?? 0) > 0)) {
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
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      sx={{ borderTop: 1, borderColor: 'divider' }}
    >
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="medicine"
              label="Medicine"
              onChange={() => {
                setValue('morning', null);
                setValue('afternoon', null);
                setValue('evening', null);
                setValue('night', null);
              }}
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
            <Input
              control={control}
              name="quantity"
              label="Quantity"
              type="number"
              rules={{
                required: 'Quantity is required',
                min: {
                  value: 1,
                  message: 'Min 1',
                },
                valueAsNumber: true,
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
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="morning"
              label="Morning"
              type="number"
              rules={{ valueAsNumber: true }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="afternoon"
              label="Afternoon"
              type="number"
              rules={{ valueAsNumber: true }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="evening"
              label="Evening"
              type="number"
              rules={{ valueAsNumber: true }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="night"
              label="Night"
              type="number"
              rules={{ valueAsNumber: true }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="numberOfDay"
              label="Number of Days"
              type="number"
              rules={{ valueAsNumber: true }}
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
          onClick={closeModal}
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
          {defaultValues ? 'Save' : 'Add'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PrescriptionItemForm;
