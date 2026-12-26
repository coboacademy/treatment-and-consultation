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
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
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
  units?: Array<{
    id: number;
    name: string;
    dosage_forms?: Array<{ id: number; name: string }>;
  }>;
  onSave: (item: IPrescriptionItemFormData) => void;
};

type PrescriptionItemFormValues = Omit<
  IPrescriptionItemFormData,
  'medicine' | 'unit' | 'instruction'
> & {
  medicine: number | '';
  instruction: number | null;
  unit_id: number | '';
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
  unit_id: item?.unit?.id ?? '',
});

const PrescriptionItemForm = ({
  item,
  medicines,
  routes,
  instructions,
  units,
  onSave,
}: Props) => {
  const availableUnits = units ?? [];
  const { closeModal } = useModal();
  const { control, handleSubmit, setValue, setError } =
    useForm<PrescriptionItemFormValues>({
      defaultValues: getDefaultPrescriptionItemValues(item),
    });
  const medicineId = useWatch({ control, name: 'medicine' });
  const morning = useWatch({ control, name: 'morning' });
  const afternoon = useWatch({ control, name: 'afternoon' });
  const evening = useWatch({ control, name: 'evening' });
  const night = useWatch({ control, name: 'night' });
  const numberOfDay = useWatch({ control, name: 'numberOfDay' });
  const unit_id = useWatch({ control, name: 'unit_id' });
  const unit = availableUnits.find(({ id }) => id === Number(unit_id));
  const dailyDose = [morning, afternoon, evening, night].reduce<number>(
    (total, dose) => total + (toNullableNumber(dose) ?? 0),
    0,
  );
  const calculatedQuantity = dailyDose * (toNullableNumber(numberOfDay) ?? 0);
  const selectedMedicine = medicines.find(({ id }) => id === medicineId);
  const relatedUnits = availableUnits.filter((unit) =>
    unit.dosage_forms?.some(
      ({ name }) =>
        name.toLowerCase() === selectedMedicine?.dosage_form?.toLowerCase(),
    ),
  );
  const otherUnits = availableUnits.filter(
    (unit) => !relatedUnits.some(({ id }) => id === unit.id),
  );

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
      unit: availableUnits.find(({ id }) => id === Number(values.unit_id)) ??
        medicine.unit ?? { id: 0, name: '' },
      instruction,
      notes: values.notes,
      quantity: calculatedQuantity,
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
            <Autocomplete
              control={control}
              name="unit_id"
              label="Unit"
              groupBy={(option) => String(option.group ?? '')}
              placeholder="Search units"
              options={[
                ...relatedUnits.map(({ id, name }) => ({
                  value: id,
                  label: name,
                  group: 'Suggested for this dosage form',
                })),
                ...otherUnits.map(({ id, name }) => ({
                  value: id,
                  label: name,
                  group: 'Other units',
                })),
              ]}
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
          {DOSE_SLOTS.map(({ name, label }) => (
            <Grid key={name} size={{ md: 6 }}>
              <NumberInput
                control={control}
                name={name}
                label={`${label} dose`}
              />
            </Grid>
          ))}
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="numberOfDay"
              label="Duration in days"
            />
          </Grid>
          <Grid size={{ md: 6 }} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography>Total Quantity:</Typography>
            <Typography sx={{ fontWeight: "bold" }}>{calculatedQuantity} {unit?.name}</Typography>
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="instruction"
              label="Instruction"
              placeholder="Search instructions"
              options={instructions}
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
