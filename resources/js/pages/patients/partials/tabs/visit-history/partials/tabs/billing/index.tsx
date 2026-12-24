import { router, usePage } from '@inertiajs/react';
import { Calculate, CreditCard, ReceiptLong, Save } from '@mui/icons-material';
import {
  Alert,
  Button,
  Card,
  Chip,
  Divider,
  Grid,
  InputAdornment,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import NumberInput from '@/components/forms/number';
import { PAYMENT_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import type { IVisitBilling, IVisitBillingFormData } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  visitId: number;
};

const CHARGES = [
  ['consultation_fees', 'Consultation Fees'],
  ['dispensing_costs', 'Medicine Costs'],
  ['paraclinic_costs', 'Para Clinic Costs'],
  ['vaccination_fees', 'Vaccination Fees'],
  ['vaccine_package_fees', 'Vaccine Package Fees'],
  ['vaccination_outcome_fees', 'Vaccination Outcome Fees'],
] as const;

const ROW = { alignItems: 'center', justifyContent: 'space-between', gap: 1 };

const getDefaultBillingValues = (
  billing: IVisitBilling | null,
): IVisitBillingFormData => ({
  paid_amount: billing?.paid_amount || null,
});

const BillingTab = ({ visitId }: Props) => {
  const { billing } = usePage<{ billing: IVisitBilling | null }>().props;
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    clearErrors,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<IVisitBillingFormData>({
    defaultValues: getDefaultBillingValues(billing),
  });
  const paidAmount = useWatch({ control, name: 'paid_amount' }) ?? 0;
  const { can } = usePermissions();
  const canUpdate = can('update_billing');

  if (!billing) {
    return (
      <Stack spacing={1} sx={{ alignItems: 'center', py: 6 }}>
        <ReceiptLong sx={{ color: 'text.disabled', fontSize: 40 }} />
        <Typography variant="h6">No billing data</Typography>
        <Typography variant="body2" color="text.secondary">
          Select an active visit to view billing information.
        </Typography>
      </Stack>
    );
  }

  const balance = billing.fee - paidAmount;
  const status =
    PAYMENT_STATUS[billing.payment_status] ?? PAYMENT_STATUS.Unpaid;

  const savePayment = (payment: {
    paid_amount: number;
    payment_status?: 'Paid';
  }) => {
    router.patch(route('visits.billing.update', visitId), payment, {
      onStart: () => {
        clearErrors();
        setIsProcessing(true);
      },
      onError: (serverErrors) =>
        setServerErrors(
          serverErrors,
          { paid_amount: payment.paid_amount },
          setError,
        ),
      onFinish: () => setIsProcessing(false),
    });
  };

  const onSubmit = handleSubmit(({ paid_amount }) =>
    savePayment({ paid_amount: paid_amount ?? 0 }),
  );

  const handleMarkPaid = () => {
    setValue('paid_amount', billing.fee || null);
    savePayment({ paid_amount: billing.fee, payment_status: 'Paid' });
  };

  return (
    <Stack spacing={3}>
      {errors.root?.message && (
        <Alert severity="error">{errors.root.message}</Alert>
      )}
      <Stack direction="row" sx={ROW}>
        <div>
          <Typography variant="h6">Billing Summary</Typography>
          <Typography variant="body2" color="text.secondary">
            All charges for this visit
          </Typography>
        </div>
        <Chip label={status.label} sx={status.sx} />
      </Stack>
      <Card sx={{ p: 2 }}>
        <Typography variant="subtitle1">Charge Breakdown</Typography>
        <Stack divider={<Divider />}>
          {CHARGES.map(([field, label]) => (
            <Stack key={field} direction="row" sx={{ ...ROW, py: 1.5 }}>
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography>{formatPrice(billing[field])}</Typography>
            </Stack>
          ))}
        </Stack>
      </Card>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 2, height: '100%' }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
              <Calculate color="action" fontSize="small" />
              <Typography variant="subtitle1">Totals</Typography>
            </Stack>
            <Stack direction="row" sx={ROW}>
              <Typography variant="body2" color="text.secondary">
                Fee
              </Typography>
              <Typography>{formatPrice(billing.fee)}</Typography>
            </Stack>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 2 }}>
            <Stack spacing={2}>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                <CreditCard color="action" fontSize="small" />
                <Typography variant="subtitle1">Payment</Typography>
              </Stack>
              <Stack direction="row" sx={ROW}>
                <Typography
                  component="label"
                  htmlFor="paid-amount"
                  variant="body2"
                  color="text.secondary"
                >
                  Paid
                </Typography>
                <NumberInput
                  control={control}
                  name="paid_amount"
                  id="paid-amount"
                  variant="outlined"
                  disabled={!canUpdate}
                  sx={{ width: 120 }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">$</InputAdornment>
                      ),
                    },
                  }}
                />
              </Stack>
              <Divider />
              <Stack direction="row" sx={ROW}>
                <Typography>Balance</Typography>
                <Typography
                  variant="subtitle1"
                  color={balance > 0 ? 'error.main' : 'success.main'}
                >
                  {formatPrice(balance)}
                </Typography>
              </Stack>
              {billing.payment_date && (
                <Typography variant="caption" color="text.secondary">
                  Last payment: {formatDate(billing.payment_date)}
                </Typography>
              )}
            </Stack>
          </Card>
        </Grid>
      </Grid>
      {canUpdate && (
        <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<Save sx={{ fontSize: 16 }} />}
            onClick={onSubmit}
            disabled={isProcessing}
          >
            Save Changes
          </Button>
          <Button
            variant="outlined"
            color="success"
            onClick={handleMarkPaid}
            disabled={isProcessing}
          >
            Mark as Fully Paid
          </Button>
        </Stack>
      )}
    </Stack>
  );
};

export default BillingTab;
