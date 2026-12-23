import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IMedicineInstruction,
  IMedicineInstructionFormData,
} from '@/interfaces';

type Props = {
  medicineInstruction?: IMedicineInstruction;
};

const getDefaultMedicineInstructionValues = (
  medicineInstruction?: IMedicineInstruction,
): IMedicineInstructionFormData => ({
  name: medicineInstruction?.name ?? '',
  description: medicineInstruction?.description ?? '',
});

const MedicineInstructionForm = ({ medicineInstruction }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } =
    useForm<IMedicineInstructionFormData>({
      defaultValues: getDefaultMedicineInstructionValues(medicineInstruction),
    });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IMedicineInstructionFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (medicineInstruction) {
      router.put(
        route('medicine-instructions.update', medicineInstruction.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(
      route('medicine-instructions.store'),
      { ...data },
      visitOptions,
    );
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
              placeholder="e.g. មុនបាយ"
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
          {medicineInstruction ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MedicineInstructionForm;
