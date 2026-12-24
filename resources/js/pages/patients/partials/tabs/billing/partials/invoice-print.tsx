import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import type { IInvoice, IPatient } from '@/interfaces';
import PatientField from '@/pages/patients/partials/patient-field';
import PrintHeading from '@/pages/patients/partials/print-heading';
import PrintToolbar from '@/pages/patients/partials/print-toolbar';
import { formatDate, formatPhoneNumber, formatPrice } from '@/utils/format';
import { calculateAge, getKhmerName } from '@/utils/helpers';

import { getPaymentMethod } from './billing-options';
import InvoiceTotals from './invoice-totals';

type Props = {
  onClose: () => void;
  patient: IPatient;
  invoice: IInvoice;
};

const TABLE = {
  borderCollapse: 'collapse',
  '& .MuiTableCell-root': {
    border: 1,
    borderColor: 'divider',
    py: 0.5,
    px: 1,
  },
};

const InvoicePrint = ({ onClose, patient, invoice }: Props) => {
  const payments = invoice.payments.filter(({ voided }) => !voided);
  const fullName = [patient.first_name, patient.last_name]
    .filter(Boolean)
    .join(' ');

  return (
    <Box className="invoice-printable">
      <PrintToolbar onClose={onClose} />
      <PrintHeading />

      <Typography
        id="invoice-print-heading"
        variant="h6"
        component="h2"
        sx={{ mt: 2, textAlign: 'center' }}
      >
        {`Invoice ${invoice.number}`}
      </Typography>
      {invoice.voided && (
        <Typography
          sx={{
            width: 'fit-content',
            mx: 'auto',
            my: 1,
            px: 2,
            border: 2,
            borderColor: 'error.main',
            color: 'error.main',
            fontWeight: 700,
          }}
        >
          {`VOID - ${formatDate(invoice.voided.at)}`}
        </Typography>
      )}

      <Box className="patient-info" sx={{ mt: 1 }}>
        <PatientField label="Khmer Name" value={getKhmerName(patient)} />
        <PatientField label="Full Name" value={fullName} />
        <PatientField
          label="Age"
          value={`${calculateAge(patient.date_of_birth)} years old`}
        />
        <PatientField
          label="Gender"
          value={patient.gender === 'male' ? 'Male' : 'Female'}
        />
        <PatientField
          label="Phone"
          value={formatPhoneNumber(patient.phone_number)}
        />
        <PatientField label="Invoice Date" value={formatDate(invoice.date)} />
      </Box>

      <TableContainer sx={{ my: 1 }}>
        <Table aria-labelledby="invoice-print-heading" sx={TABLE}>
          <TableHead>
            <TableRow>
              <TableCell width="5%" align="center">
                No.
              </TableCell>
              <TableCell width="15%">Date</TableCell>
              <TableCell>Description</TableCell>
              <TableCell width="15%" align="right">
                Amount
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {invoice.lines.map((line, index) => (
              <TableRow key={line.id}>
                <TableCell align="center">{index + 1}</TableCell>
                <TableCell>{formatDate(line.date)}</TableCell>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  {line.description}
                </TableCell>
                <TableCell align="right">{formatPrice(line.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <InvoiceTotals invoice={invoice} />
      </Box>

      <Typography
        id="invoice-print-payments"
        variant="subtitle1"
        component="h3"
        sx={{ mt: 2, breakAfter: 'avoid' }}
      >
        Payments
      </Typography>
      {payments.length === 0 ? (
        <Typography variant="body2">No payments recorded</Typography>
      ) : (
        <TableContainer sx={{ mt: 1 }}>
          <Table aria-labelledby="invoice-print-payments" sx={TABLE}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Method</TableCell>
                <TableCell>Received by</TableCell>
                <TableCell align="right">Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.date)}</TableCell>
                  <TableCell>{getPaymentMethod(payment.method)}</TableCell>
                  <TableCell>{payment.received_by ?? 'Not recorded'}</TableCell>
                  <TableCell align="right">
                    {formatPrice(payment.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default InvoicePrint;
