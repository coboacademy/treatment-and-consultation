import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Checkbox from '@/components/form/checkbox';
import DateInput from '@/components/form/date';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';
import { IVaccineLot, IVaccineLotFormData } from '@/interfaces/IVaccination';

type Props = {
  lot?: IVaccineLot;
  vaccines: { id: number; name: string }[];
  onClose: () => void;
};

const VaccineLotForm = ({ lot, vaccines, onClose }: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<IVaccineLotFormData>({
    defaultValues: {
      vaccine_id: lot?.vaccine?.id ?? null,
      lot_number: lot?.lot_number ?? '',
      expiry_date: lot?.expiry_date ?? '',
      received_quantity: lot?.received_quantity ?? null,
      unit_cost: lot?.unit_cost ?? null,
      received_at: lot?.received_at ?? '',
      is_active: lot?.is_active ?? true,
      notes: lot?.notes ?? '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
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

    if (lot) {
      router.put(`/vaccination/inventory/${lot.id}`, { ...data }, options);
      return;
    }

    router.post('/vaccination/inventory', { ...data }, options);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="vaccine_id"
              label={t('patients.vaccination.vaccine')}
              options={vaccines.map((vaccine) => ({ value: vaccine.id, label: vaccine.name }))}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="lot_number"
              label={t('patients.vaccination.lotNumber')}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="expiry_date"
              label={t('patients.vaccination.expiryDate')}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="received_quantity"
              label={t('patients.vaccination.receivedQuantity')}
              type="number"
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="unit_cost"
              label={t('patients.vaccination.unitCost')}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput control={control} name="received_at" label={t('patients.vaccination.receivedAt')} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Checkbox control={control} name="is_active" label={t('patients.vaccination.active')} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label={t('patients.shared.form.notes')} />
          </Grid>
        </Grid>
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

export default VaccineLotForm;
