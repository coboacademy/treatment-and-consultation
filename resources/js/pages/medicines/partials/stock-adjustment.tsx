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
  Typography,
} from '@mui/material';
import { useForm, useWatch, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import {
  STOCK_ADJUSTMENT_REASONS,
  type IMedicine,
  type IMedicineBatch,
  type IOption,
  type IStockAdjustmentFormData,
  type StockAdjustmentReason,
} from '@/interfaces';
import { getExpiryText, getStockLabel } from '@/utils/format';

type Props = {
  medicine: IMedicine;
  batch: IMedicineBatch;
};

const DIRECTIONS: IOption<IStockAdjustmentFormData['direction']>[] = [
  { value: 'remove', label: 'Remove from stock' },
  { value: 'add', label: 'Add to stock' },
];

const ADDING_REASONS: StockAdjustmentReason[] = ['count_correction', 'other'];

const DEFAULT_VALUES: IStockAdjustmentFormData = {
  direction: 'remove',
  quantity: null,
  reason: '',
  note: '',
};

const StockAdjustmentForm = ({ medicine, batch }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError, setValue } =
    useForm<IStockAdjustmentFormData>({ defaultValues: DEFAULT_VALUES });
  const [direction, reason] = useWatch({
    control,
    name: ['direction', 'reason'],
  });

  const { unit } = medicine;
  const reasons = STOCK_ADJUSTMENT_REASONS.filter(
    ({ value }) => direction === 'remove' || ADDING_REASONS.includes(value),
  );

  const handleDirectionChange = (value: string) => {
    if (value === 'add' && reason && !ADDING_REASONS.includes(reason)) {
      setValue('reason', '');
    }
  };

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('medicines.batches.adjustments.store', [medicine.id, batch.id]),
      { ...data },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) => {
          Object.entries(errors).forEach(([field, message]) => {
            setError(field as Path<IStockAdjustmentFormData>, {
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
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'fit-content(40%) 1fr',
            columnGap: 3,
            rowGap: 1,
            mt: 0,
            mb: 3,
            typography: 'body2',
            '& dt': { color: 'text.secondary' },
            '& dd': { m: 0 },
          }}
        >
          <dt>Batch number</dt>
          <dd>{batch.batch_number ?? '—'}</dd>
          <dt>Expiry date</dt>
          <dd>{getExpiryText(batch)}</dd>
          <dt>Remaining</dt>
          <dd>
            {getStockLabel({ stock_quantity: batch.remaining_quantity, unit })}
          </dd>
        </Box>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="direction"
              label="Change"
              options={DIRECTIONS}
              rules={{ required: 'This field is required' }}
              onChange={(e) => handleDirectionChange(e.target.value)}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <NumberInput
              control={control}
              name="quantity"
              label="Quantity"
              placeholder="e.g. 10"
              rules={{ required: 'This field is required' }}
              slotProps={{
                htmlInput: { min: 0.01, step: '0.01' },
                input: {
                  endAdornment: unit && (
                    <InputAdornment position="end">{unit.name}</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="reason"
              label="Reason"
              options={reasons}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input
              control={control}
              name="note"
              label="Note"
              placeholder="Enter note"
              rules={{
                required:
                  reason === 'other' && 'Enter a note when the reason is Other.',
              }}
              slotProps={{ htmlInput: { maxLength: 255 } }}
            />
          </Grid>
        </Grid>
        <Typography variant="caption" component="p" sx={{ mt: 2, color: 'text.secondary' }}>
          A saved adjustment cannot be edited. Fix a mistake with another one.
        </Typography>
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

export default StockAdjustmentForm;
