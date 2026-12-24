import {
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import { PAYMENT_STATUS } from '@/config/status-badges';
import type { IInvoice } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

type Props = {
  invoices: IInvoice[];
  onOpen: (invoiceId: number) => void;
};

const InvoiceTable = ({ invoices, onOpen }: Props) => {
  if (invoices.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No invoices yet
      </Typography>
    );
  }

  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Table
        aria-labelledby="invoices-heading"
        sx={{
          minWidth: 640,
          '& tbody tr:last-child td': { borderBottom: 0 },
        }}
      >
        <TableHead sx={{ bgcolor: 'grey.100' }}>
          <TableRow>
            <TableCell>Number</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Balance</TableCell>
            <TableCell>Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id} hover>
              <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                {invoice.number}
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {formatDate(invoice.date)}
              </TableCell>
              <TableCell>
                <Chip
                  label={PAYMENT_STATUS[invoice.status].label}
                  size="small"
                  sx={PAYMENT_STATUS[invoice.status].sx}
                />
              </TableCell>
              <TableCell align="right">{formatPrice(invoice.total)}</TableCell>
              <TableCell align="right">
                {formatPrice(invoice.balance)}
              </TableCell>
              <TableCell>
                <Button
                  size="small"
                  aria-label={`View invoice ${invoice.number}`}
                  onClick={() => onOpen(invoice.id)}
                >
                  View invoice
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default InvoiceTable;
