import { Add, ArrowBack } from '@mui/icons-material';
import {
  Button,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { PAYMENT_STATUS } from '@/config/status-badges';
import type { IInvoice } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

import { PAYMENT_METHODS } from './billing-options';
import PaymentForm from './payment-form';

type Props = {
  patientId: number;
  invoice: IInvoice;
  today: string;
  canUpdateBilling: boolean;
  onBack: () => void;
};

const TABLE_CONTAINER = { border: 1, borderColor: 'divider', borderRadius: 1 };

const TABLE = {
  minWidth: 480,
  '& tbody tr:last-child td': { borderBottom: 0 },
};

const HEADER = {
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 1,
  flexWrap: 'wrap',
};

const InvoiceDetails = ({
  patientId,
  invoice,
  today,
  canUpdateBilling,
  onBack,
}: Props) => {
  const { openModal } = useModal();
  const status = PAYMENT_STATUS[invoice.status];
  const totals = [
    { label: 'Subtotal', amount: formatPrice(invoice.subtotal) },
    ...(invoice.discount > 0
      ? [
        {
          label: `Discount (${invoice.discount_reason})`,
          amount: `-${formatPrice(invoice.discount)}`,
        },
      ]
      : []),
    { label: 'Total', amount: formatPrice(invoice.total) },
    { label: 'Balance', amount: formatPrice(invoice.balance) },
  ];

  const openPaymentForm = () => {
    openModal({
      title: `Record Payment for ${invoice.number}`,
      content: (
        <PaymentForm patientId={patientId} invoice={invoice} today={today} />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  return (
    <Stack sx={{ p: 2, gap: 2 }}>
      <Stack direction="row">
        <Button
          variant="outlined"
          color="secondary"
          startIcon={<ArrowBack sx={{ fontSize: 16 }} />}
          onClick={onBack}
        >
          Back to billing
        </Button>
      </Stack>

      <Stack direction="row" sx={HEADER}>
        <Stack>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <Typography id="invoice-heading" variant="h6" component="h2">
              {invoice.number}
            </Typography>
            <Chip label={status.label} size="small" sx={status.sx} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {`${formatDate(invoice.date)} · Created by ${invoice.created_by}`}
          </Typography>
        </Stack>
        {canUpdateBilling && invoice.balance > 0 && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={openPaymentForm}
          >
            Record payment
          </Button>
        )}
      </Stack>

      <TableContainer sx={TABLE_CONTAINER}>
        <Table aria-labelledby="invoice-heading" sx={TABLE}>
          <TableHead sx={{ bgcolor: 'grey.100' }}>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Description</TableCell>
              <TableCell align="right">Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {invoice.lines.map((line) => (
              <TableRow key={line.id}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {formatDate(line.date)}
                </TableCell>
                <TableCell sx={{ width: '70%', overflowWrap: 'anywhere' }}>
                  {line.description}
                </TableCell>
                <TableCell align="right">{formatPrice(line.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack
        component="dl"
        sx={{
          alignSelf: 'flex-end',
          width: '100%',
          maxWidth: 360,
          gap: 1,
          m: 0,
          '& dd': { m: 0, fontWeight: 600 },
        }}
      >
        {totals.map(({ label, amount }) => (
          <Stack
            key={label}
            direction="row"
            sx={{ justifyContent: 'space-between', gap: 2 }}
          >
            <Typography
              component="dt"
              sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
            >
              {label}
            </Typography>
            <Typography component="dd">{amount}</Typography>
          </Stack>
        ))}
      </Stack>

      <Typography id="payments-heading" variant="h6" component="h3">
        Payments
      </Typography>
      {invoice.payments.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No payments recorded
        </Typography>
      ) : (
        <TableContainer sx={TABLE_CONTAINER}>
          <Table aria-labelledby="payments-heading" sx={TABLE}>
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Method</TableCell>
                <TableCell>Received by</TableCell>
                <TableCell align="right">Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invoice.payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {formatDate(payment.date)}
                  </TableCell>
                  <TableCell>{PAYMENT_METHODS[payment.method]}</TableCell>
                  <TableCell>{payment.received_by}</TableCell>
                  <TableCell align="right">
                    {formatPrice(payment.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
};

export default InvoiceDetails;
