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
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import DateInput from '@/components/forms/date';
import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import type { IInvoice, IPaymentFormData } from '@/interfaces';
import { formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

import { BILLING_RELOAD_PROPS, PAYMENT_METHOD_OPTIONS } from './billing-options';

type Props = {
  patientId: number;
  invoice: IInvoice;
  today: string;
};

const getDefaultPaymentValues = (
  invoice: IInvoice,
  today: string,
): IPaymentFormData => ({
  amount: invoice.balance,
  method: 'cash',
  date: today,
});

const PaymentForm = ({ patientId, invoice, today }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IPaymentFormData>({
    defaultValues: getDefaultPaymentValues(invoice, today),
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('patients.invoices.payments.store', [patientId, invoice.id]),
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
        <Typography sx={{ mb: 3 }}>
          {`Balance: ${formatPrice(invoice.balance)}`}
        </Typography>
        <Grid container spacing={3}>
          <Grid size={12}>
            <NumberInput
              control={control}
              name="amount"
              label="Amount"
              rules={{
                required: 'This field is required',
                min: {
                  value: 0.01,
                  message: 'The amount must be more than $0',
                },
                max: {
                  value: invoice.balance,
                  message: 'The amount cannot exceed the balance',
                },
              }}
              slotProps={{
                htmlInput: { min: 0.01, step: '0.01' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Select
              control={control}
              name="method"
              label="Method"
              options={PAYMENT_METHOD_OPTIONS}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <DateInput
              control={control}
              name="date"
              label="Date"
              valueFormat="YYYY-MM-DD"
              maxDate={dayjs(today)}
              rules={{
                required: 'This field is required',
                validate: (value) =>
                  !value ||
                  value <= today ||
                  'The payment date cannot be in the future',
              }}
            />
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
          Save
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PaymentForm;
