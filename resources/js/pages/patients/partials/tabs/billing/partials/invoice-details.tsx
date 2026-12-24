import { Add, ArrowBack, Block, Print } from '@mui/icons-material';
import {
  Alert,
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
import { useState } from 'react';

import { useModal } from '@/components/ui/modal';
import { PAYMENT_STATUS } from '@/config/status-badges';
import type { IBillingDecision, IInvoice, IPatient, IPayment } from '@/interfaces';
import {
  formatCreatedDateTime,
  formatDate,
  formatPrice,
} from '@/utils/format';

import { getPaymentMethod, MOVED_FROM_VISIT } from './billing-options';
import InvoicePrintDialog from './invoice-print-dialog';
import InvoiceTotals from './invoice-totals';
import PaymentForm from './payment-form';
import ReasonForm from './reason-form';

type Props = {
  patient: IPatient;
  invoice: IInvoice;
  today: string;
  canUpdateBilling: boolean;
  canVoidBilling: boolean;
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

const getVoidText = ({ by, at, reason }: IBillingDecision) =>
  `Voided by ${by} on ${formatCreatedDateTime(at)}. Reason: ${reason}`;

const InvoiceDetails = ({
  patient,
  invoice,
  today,
  canUpdateBilling,
  canVoidBilling,
  onBack,
}: Props) => {
  const patientId = patient.id;
  const { openModal } = useModal();
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const status = PAYMENT_STATUS[invoice.status];
  const canVoidInvoice = canVoidBilling && !invoice.voided;
  const hasActivePayments = invoice.payments.some(({ voided }) => !voided);
  const hasVoidedPayments = invoice.payments.some(({ voided }) => voided);

  const openPaymentForm = () => {
    openModal({
      title: `Record Payment for ${invoice.number}`,
      content: (
        <PaymentForm patientId={patientId} invoice={invoice} today={today} />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const openVoidInvoiceForm = () => {
    openModal({
      title: `Void ${invoice.number}`,
      content: (
        <ReasonForm
          method="patch"
          url={route('patients.invoices.void', [patientId, invoice.id])}
          description="The invoice stays on record as void and its charges return to not invoiced. This action cannot be undone."
          submitLabel="Void invoice"
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const openVoidPaymentForm = (payment: IPayment) => {
    openModal({
      title: `Void Payment of ${formatPrice(payment.amount)}`,
      content: (
        <ReasonForm
          method="patch"
          url={route('patients.invoices.payments.void', [
            patientId,
            invoice.id,
            payment.id,
          ])}
          description={`The payment from ${formatDate(payment.date)} stays on record as void and its amount returns to the balance of ${invoice.number}. This action cannot be undone.`}
          submitLabel="Void payment"
        />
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
            {`${formatDate(invoice.date)} · ${invoice.created_by ? `Created by ${invoice.created_by}` : MOVED_FROM_VISIT}`}
          </Typography>
        </Stack>
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            startIcon={<Print sx={{ fontSize: 16 }} />}
            onClick={() => setIsPrintOpen(true)}
          >
            Print
          </Button>
          {canVoidInvoice && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<Block sx={{ fontSize: 16 }} />}
              disabled={hasActivePayments}
              onClick={openVoidInvoiceForm}
            >
              Void invoice
            </Button>
          )}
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
      </Stack>
      {canVoidInvoice && hasActivePayments && (
        <Typography variant="body2" color="text.secondary">
          To void this invoice, void its payments first.
        </Typography>
      )}
      {invoice.voided && (
        <Alert severity="warning" sx={{ overflowWrap: 'anywhere' }}>
          {getVoidText(invoice.voided)}
        </Alert>
      )}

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

      <InvoiceTotals invoice={invoice} />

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
                {hasVoidedPayments && <TableCell>Status</TableCell>}
                <TableCell align="right">Amount</TableCell>
                {canVoidBilling && hasActivePayments && (
                  <TableCell>Action</TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {invoice.payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {formatDate(payment.date)}
                  </TableCell>
                  <TableCell>{getPaymentMethod(payment.method)}</TableCell>
                  <TableCell>{payment.received_by ?? 'Not recorded'}</TableCell>
                  {hasVoidedPayments && (
                    <TableCell sx={{ overflowWrap: 'anywhere' }}>
                      {payment.voided ? (
                        <Stack sx={{ alignItems: 'flex-start', gap: 1 }}>
                          <Chip
                            label={PAYMENT_STATUS.Void.label}
                            size="small"
                            sx={PAYMENT_STATUS.Void.sx}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {getVoidText(payment.voided)}
                          </Typography>
                        </Stack>
                      ) : (
                        'Received'
                      )}
                    </TableCell>
                  )}
                  <TableCell
                    align="right"
                    sx={{
                      textDecoration: payment.voided ? 'line-through' : 'none',
                    }}
                  >
                    {formatPrice(payment.amount)}
                  </TableCell>
                  {canVoidBilling && hasActivePayments && (
                    <TableCell>
                      {!payment.voided && (
                        <Button
                          size="small"
                          color="error"
                          aria-label={`Void payment of ${formatPrice(payment.amount)} from ${formatDate(payment.date)}`}
                          onClick={() => openVoidPaymentForm(payment)}
                        >
                          Void
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <InvoicePrintDialog
        open={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        patient={patient}
        invoice={invoice}
      />
    </Stack>
  );
};

export default InvoiceDetails;
