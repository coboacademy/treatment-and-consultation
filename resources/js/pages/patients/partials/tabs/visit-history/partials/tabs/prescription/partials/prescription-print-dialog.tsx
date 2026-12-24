import { Dialog } from '@mui/material';

import type { IOption, IPatient, IPrescription } from '@/interfaces';

import PrescriptionPrint from './print';

type Props = {
  open: boolean;
  onClose: () => void;
  patient: IPatient;
  prescription: IPrescription;
  diagnoses: string[];
  instructionOptions: IOption<number>[];
};

const PrescriptionPrintDialog = ({ open, onClose, ...printProps }: Props) => {
  return (
    <Dialog
      open={open}
      maxWidth="md"
      onClose={onClose}
      slotProps={{ transition: { onEntered: () => window.print() } }}
      scroll="body"
    >
      <PrescriptionPrint onClose={onClose} {...printProps} />
    </Dialog>
  );
};

export default PrescriptionPrintDialog;
