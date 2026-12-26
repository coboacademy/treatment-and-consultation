import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IDosageForm, IDosageFormFormData } from '@/interfaces';

type Props = {
  dosageForm?: IDosageForm;
};

const getDefaultDosageFormValues = (
  dosageForm?: IDosageForm,
): IDosageFormFormData => ({
  name: dosageForm?.name ?? '',
  description: dosageForm?.description ?? '',
});

const DosageFormForm = ({ dosageForm }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IDosageFormFormData>({
    defaultValues: getDefaultDosageFormValues(dosageForm),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IDosageFormFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (dosageForm) {
      router.put(
        route('dosage-forms.update', dosageForm.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('dosage-forms.store'), { ...data }, visitOptions);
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
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {dosageForm ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default DosageFormForm;
