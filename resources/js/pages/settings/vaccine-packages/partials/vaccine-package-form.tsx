import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Add, Delete, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  FormHelperText,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useFieldArray, useForm } from 'react-hook-form';

import Checkbox from '@/components/forms/checkbox';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IVaccine,
  IVaccinePackage,
  IVaccinePackageFormData,
} from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  vaccinePackage?: IVaccinePackage;
  vaccines: Pick<IVaccine, 'id' | 'name'>[];
};

const getDefaultItemValues = (vaccines: Props['vaccines']) => ({
  vaccine_id: vaccines[0]?.id ?? 0,
  doses: 1,
});

const getDefaultVaccinePackageValues = (
  vaccines: Props['vaccines'],
  vaccinePackage?: IVaccinePackage,
): IVaccinePackageFormData => ({
  name: vaccinePackage?.name ?? '',
  description: vaccinePackage?.description ?? '',
  price: vaccinePackage?.price ?? 0,
  validity_days: vaccinePackage?.validity_days ?? null,
  is_active: vaccinePackage?.is_active ?? true,
  items: vaccinePackage?.items.map(({ vaccine_id, doses }) => ({
    vaccine_id,
    doses,
  })) ?? [getDefaultItemValues(vaccines)],
});

const VaccinePackageForm = ({ vaccinePackage, vaccines }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccinePackageFormData>({
    defaultValues: getDefaultVaccinePackageValues(vaccines, vaccinePackage),
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
    rules: { required: 'Add at least one item' },
  });
  const itemsError = errors.items?.root?.message ?? errors.items?.message;

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) =>
        setServerErrors(errors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (vaccinePackage) {
      router.put(
        route('settings.vaccine-packages.update', vaccinePackage.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(
      route('settings.vaccine-packages.store'),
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
          <Grid size={{ md: 8 }}>
            <Input
              control={control}
              name="name"
              label="Package name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <NumberInput
              control={control}
              name="price"
              label="Price"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="validity_days"
              label="Validity (days)"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="is_active" label="Active" />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="description"
              label="Description"
            />
          </Grid>
        </Grid>

        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            mt: 3,
            mb: 1,
          }}
        >
          <Typography variant="subtitle2">Package items</Typography>
          <Button
            size="small"
            startIcon={<Add fontSize="small" />}
            onClick={() => append(getDefaultItemValues(vaccines))}
          >
            Add item
          </Button>
        </Stack>
        <Stack spacing={1.5}>
          {fields.map((field, index) => (
            <Stack
              key={field.id}
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center' }}
            >
              <Box sx={{ flex: 1 }}>
                <Select
                  control={control}
                  name={`items.${index}.vaccine_id`}
                  label="Vaccine"
                  options={vaccines.map((vaccine) => ({
                    value: vaccine.id,
                    label: vaccine.name,
                  }))}
                  rules={{ required: 'This field is required' }}
                />
              </Box>
              <Box sx={{ width: 140 }}>
                <NumberInput
                  control={control}
                  name={`items.${index}.doses`}
                  label="Doses"
                  rules={{ required: 'This field is required' }}
                />
              </Box>
              <IconButton
                color="error"
                disabled={fields.length === 1}
                onClick={() => remove(index)}
                aria-label={`Delete item ${index + 1}`}
              >
                <Delete />
              </IconButton>
            </Stack>
          ))}
        </Stack>
        {itemsError && <FormHelperText error>{itemsError}</FormHelperText>}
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
          {vaccinePackage ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccinePackageForm;
