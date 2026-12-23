import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { Add as Plus, Delete as Trash } from '@mui/icons-material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import Checkbox from '@/components/forms/checkbox';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { IVaccinePackage, IVaccinePackageFormData } from '@/interfaces';

type Props = {
  package?: IVaccinePackage;
  vaccines: { id: number; name: string }[];
  onClose: () => void;
};

const VaccinePackageForm = ({
  package: vaccinePackage,
  vaccines,
  onClose,
}: Props) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<IVaccinePackageFormData>({
    defaultValues: {
      name: vaccinePackage?.name ?? '',
      description: vaccinePackage?.description ?? '',
      price: vaccinePackage?.price ?? 0,
      validity_days: vaccinePackage?.validity_days ?? null,
      is_active: vaccinePackage?.is_active ?? true,
      items: vaccinePackage?.items.map((item) => ({
        vaccine_id: item.vaccine_id,
        doses: item.doses,
      })) ?? [{ vaccine_id: vaccines[0]?.id ?? 0, doses: 1 }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    const payload = {
      ...data,
      items: data.items.map((item) => ({
        vaccine_id: item.vaccine_id,
        doses: item.doses,
      })),
    };
    const options = {
      onSuccess: () => onClose(),
      onError: (errors: Record<string, string>) => {
        toast('Unable to save vaccination', {
          variant: 'error',
          description: Object.values(errors)[0],
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (vaccinePackage) {
      router.put(
        `/settings/vaccine-packages/${vaccinePackage.id}`,
        payload,
        options,
      );
      return;
    }

    router.post('/settings/vaccine-packages', payload, options);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ md: 8 }}>
            <Input
              control={control}
              name="name"
              label={'Package name'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="price"
              label={'Price'}
              type="number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="validity_days"
              label={'Validity (days)'}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="is_active" label={'Active'} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="description"
              label={'Description'}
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
          <Typography variant="subtitle2">{'Package items'}</Typography>
          <Button
            size="small"
            startIcon={<Plus fontSize="small" />}
            onClick={() =>
              append({ vaccine_id: vaccines[0]?.id ?? 0, doses: 1 })
            }
          >
            {'Add item'}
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
                  label={'Vaccine'}
                  options={vaccines.map((vaccine) => ({
                    value: vaccine.id,
                    label: vaccine.name,
                  }))}
                  rules={{ required: 'This field is required' }}
                />
              </Box>
              <Box sx={{ width: 140 }}>
                <Input
                  control={control}
                  name={`items.${index}.doses`}
                  label={'Doses'}
                  type="number"
                  rules={{ required: 'This field is required' }}
                />
              </Box>
              <IconButton
                color="error"
                disabled={fields.length === 1}
                onClick={() => remove(index)}
                aria-label={'Delete'}
              >
                <Trash />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" color="secondary" onClick={onClose}>
          {'Cancel'}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {'Save'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccinePackageForm;
