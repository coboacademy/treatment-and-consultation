import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IMedicationRoute, IMedicationRouteFormData } from '@/interfaces';

type Props = {
  medicationRoute?: IMedicationRoute;
};

const getDefaultMedicationRouteValues = (
  medicationRoute?: IMedicationRoute,
): IMedicationRouteFormData => ({
  name: medicationRoute?.name ?? '',
  description: medicationRoute?.description ?? '',
});

const MedicationRouteForm = ({ medicationRoute }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IMedicationRouteFormData>(
    {
      defaultValues: getDefaultMedicationRouteValues(medicationRoute),
    },
  );

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IMedicationRouteFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (medicationRoute) {
      router.put(
        route('routes.update', medicationRoute.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('routes.store'), { ...data }, visitOptions);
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
              placeholder="e.g. PO (Oral)"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="description"
              label="Description"
            />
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
          {medicationRoute ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MedicationRouteForm;
