import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Typography,
} from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import NumberInput from '@/components/forms/number';
import { useModal } from '@/components/ui/modal';
import type { IMedicine, IMedicineStockFormData } from '@/interfaces';
import { getStockLabel } from '@/utils/format';

type Props = {
  medicine: IMedicine;
};

const StockForm = ({ medicine }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IMedicineStockFormData>({
    defaultValues: { change: null },
  });

  const onSubmit = handleSubmit((data) => {
    router.patch(
      route('medicines.stock', medicine.id),
      { ...data },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) => {
          Object.entries(errors).forEach(([field, message]) => {
            setError(field as Path<IMedicineStockFormData>, {
              type: 'server',
              message,
            });
          });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Typography sx={{ mb: 3 }}>In stock: {getStockLabel(medicine)}</Typography>
        <NumberInput
          control={control}
          name="change"
          label="Quantity to add"
          placeholder="e.g. 100, or -5 to remove"
          slotProps={{ htmlInput: { step: '0.01' } }}
          rules={{ required: 'This field is required' }}
        />
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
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
          Save
        </Button>
      </DialogActions>
    </Box>
  );
};

export default StockForm;
