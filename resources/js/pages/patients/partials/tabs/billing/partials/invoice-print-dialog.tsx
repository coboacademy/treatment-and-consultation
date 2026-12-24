import { Dialog } from '@mui/material';

import type { IInvoice, IPatient } from '@/interfaces';

import InvoicePrint from './invoice-print';

type Props = {
  open: boolean;
  onClose: () => void;
  patient: IPatient;
  invoice: IInvoice;
};

const InvoicePrintDialog = ({ open, onClose, ...printProps }: Props) => {
  return (
    <Dialog
      className="invoice-print-dialog"
      open={open}
      maxWidth="md"
      fullWidth
      onClose={onClose}
      aria-labelledby="invoice-print-heading"
      slotProps={{ transition: { onEntered: () => window.print() } }}
      scroll="body"
    >
      <InvoicePrint onClose={onClose} {...printProps} />
    </Dialog>
  );
};

export default InvoicePrintDialog;
