import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  InputAdornment,
} from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import { useModal } from '@/components/ui/modal';
import type { IMedicine, IOpeningStockFormData } from '@/interfaces';

type Props = {
  medicine: IMedicine;
};

const DEFAULT_VALUES: IOpeningStockFormData = {
  quantity: null,
  expiry_date: null,
  batch_number: '',
  unit_cost: null,
};

const OpeningStockForm = ({ medicine }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IOpeningStockFormData>({
    defaultValues: DEFAULT_VALUES,
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('medicines.opening-stock.store', medicine.id),
      { ...data },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) => {
          Object.entries(errors).forEach(([field, message]) => {
            setError(field as Path<IOpeningStockFormData>, {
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
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="quantity"
              label="Quantity"
              placeholder="e.g. 100"
              rules={{ required: 'This field is required' }}
              slotProps={{
                htmlInput: { min: 0.01, step: '0.01' },
                input: {
                  endAdornment: medicine.unit && (
                    <InputAdornment position="end">
                      {medicine.unit.name}
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="expiry_date"
              label="Expiry Date"
              valueFormat="YYYY-MM-DD"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="batch_number"
              label="Batch Number"
              placeholder="Enter batch number"
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="unit_cost"
              label="Unit Cost"
              slotProps={{
                htmlInput: { min: 0, step: '0.0001' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
        </Grid>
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

export default OpeningStockForm;
