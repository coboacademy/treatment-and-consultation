import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  InputAdornment,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import CheckboxGroup from '@/components/forms/checkbox-group';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import { useModal } from '@/components/ui/modal';
import type { ICharge, IInvoiceFormData } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

import { BILLING_RELOAD_PROPS } from './billing-options';

type Props = {
  patientId: number;
  charges: ICharge[];
};

const hasPrice = (charge: ICharge): charge is ICharge & { amount: number } =>
  charge.amount !== null;

const getDefaultInvoiceValues = (charges: ICharge[]): IInvoiceFormData => ({
  charge_ids: charges.map(({ id }) => id),
  discount: null,
  discount_reason: '',
});

const InvoiceForm = ({ patientId, charges }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const pricedCharges = charges.filter(hasPrice);
  const hasMissingPrices = pricedCharges.length < charges.length;
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IInvoiceFormData>({
    defaultValues: getDefaultInvoiceValues(pricedCharges),
  });
  const [chargeIds, discountValue] = useWatch({
    control,
    name: ['charge_ids', 'discount'],
  });
  const discount = discountValue ?? 0;
  const hasDiscount = discount > 0;
  const subtotal =
    Math.round(
      pricedCharges
        .filter(({ id }) => chargeIds.includes(id))
        .reduce((sum, { amount }) => sum + amount, 0) * 100,
    ) / 100;

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('patients.invoices.store', patientId),
      { ...data },
      {
        preserveScroll: true,
        preserveState: true,
        only: BILLING_RELOAD_PROPS,
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (serverErrors) => setServerErrors(serverErrors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        {hasMissingPrices && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            Charges with a missing price are left out. They can be invoiced once
            the price is set.
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={12}>
            <CheckboxGroup
              control={control}
              name="charge_ids"
              label="Charges"
              grid
              rules={{ required: 'Select at least one charge' }}
              options={pricedCharges.map((charge) => ({
                value: charge.id,
                colSpan: 12,
                label: `${formatDate(charge.date)} · ${charge.description} · ${formatPrice(charge.amount)}`,
              }))}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <NumberInput
              control={control}
              name="discount"
              label="Discount"
              rules={{
                min: { value: 0, message: 'The discount cannot be negative' },
                max: {
                  value: subtotal,
                  message: 'The discount cannot exceed the subtotal',
                },
              }}
              slotProps={{
                htmlInput: { min: 0, step: '0.01' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Input
              control={control}
              name="discount_reason"
              label="Discount Reason"
              disabled={!hasDiscount}
              rules={{
                required: hasDiscount && 'Enter a reason for the discount',
              }}
              slotProps={{ htmlInput: { maxLength: 255 } }}
            />
          </Grid>
          <Grid size={12}>
            <Stack
              direction="row"
              sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}
            >
              <Typography>{`Subtotal: ${formatPrice(subtotal)}`}</Typography>
              <Typography variant="subtitle1" component="p">
                {`Total: ${formatPrice(Math.max(subtotal - discount, 0))}`}
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={closeModal}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          Create
        </Button>
      </DialogActions>
    </Box>
  );
};

export default InvoiceForm;
