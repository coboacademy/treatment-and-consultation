import { router, usePage } from '@inertiajs/react';
import { Calculate, CreditCard, ReceiptLong, Save } from '@mui/icons-material';
import {
  Button,
  Card,
  Chip,
  Divider,
  Grid,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';

import { PAYMENT_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';

type Props = {
  visitId: number;
};

interface IBillingData {
  consultation_fees: number;
  dispensing_costs: number;
  paraclinic_costs: number;
  vaccination_fees: number;
  vaccine_package_fees: number;
  vaccination_outcome_fees: number;
  fee: number;
  paid_amount: number;
  payment_status: string;
  payment_date: string | null;
}

const CHARGES = [
  ['consultation_fees', 'Consultation Fees'],
  ['dispensing_costs', 'Medicine Costs'],
  ['paraclinic_costs', 'Para Clinic Costs'],
  ['vaccination_fees', 'Vaccination Fees'],
  ['vaccine_package_fees', 'Vaccine Package Fees'],
  ['vaccination_outcome_fees', 'Vaccination Outcome Fees'],
] as const;

const ROW = { alignItems: 'center', justifyContent: 'space-between', gap: 1 };

const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

const BillingTab = ({ visitId }: Props) => {
  const { billing } = usePage<{ billing: IBillingData | null }>().props;
  const [paidAmount, setPaidAmount] = useState(billing?.paid_amount ?? 0);
  const [isSaving, setIsSaving] = useState(false);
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
    setIsSaving(true);
    router.patch(route('visits.billing.update', visitId), payment, {
      onFinish: () => setIsSaving(false),
    });
  };

  const handleMarkPaid = () => {
    setPaidAmount(billing.fee);
    savePayment({ paid_amount: billing.fee, payment_status: 'Paid' });
  };

  return (
    <Stack spacing={3}>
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
              <Typography>{formatCurrency(billing[field])}</Typography>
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
              <Typography>{formatCurrency(billing.fee)}</Typography>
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
                <TextField
                  id="paid-amount"
                  type="number"
                  value={paidAmount || ''}
                  disabled={!canUpdate}
                  onChange={(event) =>
                    setPaidAmount(parseFloat(event.target.value) || 0)
                  }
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
                  {formatCurrency(balance)}
                </Typography>
              </Stack>
              {billing.payment_date && (
                <Typography variant="caption" color="text.secondary">
                  Last payment:{' '}
                  {new Date(billing.payment_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: '2-digit',
                    year: 'numeric',
                  })}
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
            onClick={() => savePayment({ paid_amount: paidAmount })}
            disabled={isSaving}
          >
            Save Changes
          </Button>
          <Button
            variant="outlined"
            color="success"
            onClick={handleMarkPaid}
            disabled={isSaving}
          >
            Mark as Fully Paid
          </Button>
        </Stack>
      )}
    </Stack>
  );
};

export default BillingTab;
