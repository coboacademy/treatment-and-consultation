import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import Checkbox from '@/components/forms/checkbox';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { IVaccineLot, IVaccineLotFormData } from '@/interfaces';

type Props = {
  lot?: IVaccineLot;
  vaccines: { id: number; name: string }[];
  onClose: () => void;
};

const VaccineLotForm = ({ lot, vaccines, onClose }: Props) => {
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
        toast('Unable to save vaccination', {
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
              label={'Vaccine'}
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
              label={'Lot number'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="expiry_date"
              label={'Expiry date'}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="received_quantity"
              label={'Received'}
              type="number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="unit_cost"
              label={'Unit cost'}
              type="number"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="received_at"
              label={'Received date'}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Checkbox control={control} name="is_active" label={'Active'} />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label={'Notes'} />
          </Grid>
        </Grid>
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

export default VaccineLotForm;
