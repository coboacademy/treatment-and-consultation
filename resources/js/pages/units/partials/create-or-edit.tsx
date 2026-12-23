import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IUnit, IUnitFormData } from '@/interfaces';

type Props = {
  unit?: IUnit;
};

const getDefaultUnitValues = (unit?: IUnit): IUnitFormData => ({
  name: unit?.name ?? '',
  description: unit?.description ?? '',
});

const UnitForm = ({ unit }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IUnitFormData>({
    defaultValues: getDefaultUnitValues(unit),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IUnitFormData>, { type: 'server', message });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (unit) {
      router.put(
        route('settings.units.update', unit.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('settings.units.store'), { ...data }, visitOptions);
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
          {unit ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default UnitForm;
