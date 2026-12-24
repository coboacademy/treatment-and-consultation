import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { ISupplier, ISupplierFormData } from '@/interfaces';

type Props = {
  supplier?: ISupplier;
};

const getDefaultSupplierValues = (supplier?: ISupplier): ISupplierFormData => ({
  name: supplier?.name ?? '',
  phone_number: supplier?.phone_number ?? '',
  address: supplier?.address ?? '',
  notes: supplier?.notes ?? '',
});

const SupplierForm = ({ supplier }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<ISupplierFormData>({
    defaultValues: getDefaultSupplierValues(supplier),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<ISupplierFormData>, { type: 'server', message });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (supplier) {
      router.put(
        route('settings.suppliers.update', supplier.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('settings.suppliers.store'), { ...data }, visitOptions);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Input
              control={control}
              name="name"
              label="Name"
              placeholder="Enter name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <Input
              control={control}
              name="phone_number"
              label="Phone Number"
            />
          </Grid>
          <Grid size={12}>
            <Input control={control} name="address" label="Address" />
          </Grid>
          <Grid size={12}>
            <Textarea control={control} name="notes" label="Notes" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={() => closeModal()} variant="outlined" color="secondary">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {supplier ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default SupplierForm;
