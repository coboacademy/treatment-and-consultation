import { useForm } from 'react-hook-form';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import Autocomplete from '@/components/form/autocomplete';
import {
  IMedicine,
  IMedicineFormData,
  DOSAGE_FORMS,
} from '@/interfaces/IMedicine';
import { IUnit } from '@/interfaces/IUnit';
import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { useToast } from '@/components/toast';
import {
  DialogActions,
  DialogContent,
  Grid,
  Box,
  Button,
  InputAdornment,
} from '@mui/material';
import { useModal } from '@/components/modal';
import { text } from '@/text';
import { IOption } from '@/interfaces/IOption';
interface MedicineFormProps {
  medicine?: IMedicine;
  units: IUnit[];
}
const MedicineForm = ({ medicine, units }: MedicineFormProps) => {
  const t = text;
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const [categories, setCategories] = useState<IOption<number>[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const { toast } = useToast();
  const { control, handleSubmit } = useForm<IMedicineFormData>({
    defaultValues: medicine ?? {
      name: '',
      dosage_form: undefined,
      description: '',
      strength: '',
      category_id: null,
      unit_id: null,
      unit_price: null,
    },
  });
  useEffect(() => {
    const controller = new AbortController();
    setCategoriesLoading(true);
    fetch('/api/categories', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load categories');
        return res.json();
      })
      .then(
        (
          data: {
            id: number;
            name: string;
          }[],
        ) => {
          setCategories(
            data.map((item) => ({ value: item.id, label: item.name })),
          );
        },
      )
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          toast('Failed to load categories', { variant: 'error' });
        }
      })
      .finally(() => setCategoriesLoading(false));
    return () => controller.abort();
  }, [toast, t]);
  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    if (medicine) {
      router.put(
        `/medicines/${medicine.id}`,
        { ...data },
        {
          onFinish: () => {
            closeModal();
            setIsProcessing(false);
          },
        },
      );
      return;
    }
    router.post(
      '/medicines',
      { ...data },
      {
        onError: (errors) => {
          if (errors.name) {
            toast('Unable to create medicine', {
              variant: 'error',
              description: errors.name,
            });
          }
        },
        onFinish: () => {
          closeModal();
          setIsProcessing(false);
        },
      },
    );
  });
  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="name"
              label={'Name'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="dosage_form"
              label={'Dosage Form'}
              options={DOSAGE_FORMS.map((option) => ({
                ...option,
                label: t(option.label),
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="category_id"
              label={'Category'}
              options={categories}
              disabled={categoriesLoading}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="unit_id"
              label={'Unit'}
              options={units.map((unit) => ({
                value: unit.id,
                label: unit.name,
              }))}
              rules={{ required: 'Please select unit' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input control={control} name="strength" label={'Strength'} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="unit_price"
              label={'Unit Price'}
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
          <Grid size={{ md: 12 }}>
            <Input control={control} name="description" label={'Description'} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={() => closeModal()} variant="outlined">
          {'Cancel'}
        </Button>
        <Button type="submit" disabled={isProcessing} variant="contained">
          {medicine ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};
export default MedicineForm;
