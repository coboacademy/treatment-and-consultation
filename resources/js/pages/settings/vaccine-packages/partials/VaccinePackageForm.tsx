import { Box, Button, DialogActions, DialogContent, Grid, IconButton, Stack, Typography } from '@mui/material';
import { Add as Plus, Delete as Trash } from '@mui/icons-material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Checkbox from '@/components/form/checkbox';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';
import { IVaccinePackage, IVaccinePackageFormData } from '@/interfaces/IVaccination';

type Props = {
  package?: IVaccinePackage;
  vaccines: { id: number; name: string }[];
  onClose: () => void;
};

const VaccinePackageForm = ({ package: vaccinePackage, vaccines, onClose }: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<IVaccinePackageFormData>({
    defaultValues: {
      name: vaccinePackage?.name ?? '',
      description: vaccinePackage?.description ?? '',
      price: vaccinePackage?.price ?? 0,
      validity_days: vaccinePackage?.validity_days ?? null,
      is_active: vaccinePackage?.is_active ?? true,
      items:
        vaccinePackage?.items.map((item) => ({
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
        toast(t('patients.vaccination.saveError'), {
          variant: 'error',
          description: Object.values(errors)[0],
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (vaccinePackage) {
      router.put(`/settings/vaccine-packages/${vaccinePackage.id}`, payload, options);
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
              label={t('patients.vaccination.packageName')}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 4 }}>
            <Input
              control={control}
              name="price"
              label={t('patients.vaccination.price')}
              type="number"
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="validity_days"
              label={t('patients.vaccination.validityDays')}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="is_active" label={t('patients.vaccination.active')} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              control={control}
              name="description"
              label={t('patients.vaccination.description')}
            />
          </Grid>
        </Grid>

        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 3, mb: 1 }}>
          <Typography variant="subtitle2">{t('patients.vaccination.packageItems')}</Typography>
          <Button
            size="small"
            startIcon={<Plus fontSize="small" />}
            onClick={() => append({ vaccine_id: vaccines[0]?.id ?? 0, doses: 1 })}
          >
            {t('patients.vaccination.addItem')}
          </Button>
        </Stack>
        <Stack spacing={1.5}>
          {fields.map((field, index) => (
            <Stack key={field.id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box sx={{ flex: 1 }}>
                <Select
                  control={control}
                  name={`items.${index}.vaccine_id`}
                  label={t('patients.vaccination.vaccine')}
                  options={vaccines.map((vaccine) => ({ value: vaccine.id, label: vaccine.name }))}
                  rules={{ required: t('common.required') }}
                />
              </Box>
              <Box sx={{ width: 140 }}>
                <Input
                  control={control}
                  name={`items.${index}.doses`}
                  label={t('patients.vaccination.doses')}
                  type="number"
                  rules={{ required: t('common.required') }}
                />
              </Box>
              <IconButton
                color="error"
                disabled={fields.length === 1}
                onClick={() => remove(index)}
                aria-label={t('common.delete')}
              >
                <Trash />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccinePackageForm;
