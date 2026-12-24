import { router } from '@inertiajs/react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';

import type { IWaivedCharge } from '@/interfaces';
import {
  formatCreatedDateTime,
  formatDate,
  formatPrice,
} from '@/utils/format';

import { BILLING_RELOAD_PROPS, CHARGE_SOURCES } from './billing-options';

type Props = {
  patientId: number;
  charges: IWaivedCharge[];
  canVoid: boolean;
};

const WaivedChargeTable = ({ patientId, charges, canVoid }: Props) => {
  const [processingId, setProcessingId] = useState<number | null>(null);

  const undoWaive = (charge: IWaivedCharge) => {
    router.delete(
      route('patients.charges.waiver.destroy', [patientId, charge.id]),
      {
        preserveScroll: true,
        preserveState: true,
        only: BILLING_RELOAD_PROPS,
        onStart: () => setProcessingId(charge.id),
        onFinish: () => setProcessingId(null),
      },
    );
  };

  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Table
        aria-labelledby="waived-heading"
        sx={{
          minWidth: 640,
          '& tbody tr:last-child td': { borderBottom: 0 },
        }}
      >
        <TableHead sx={{ bgcolor: 'grey.100' }}>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Source</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Waived</TableCell>
            <TableCell align="right">Amount</TableCell>
            {canVoid && <TableCell>Action</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {charges.map((charge) => (
            <TableRow key={charge.id} hover>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {formatDate(charge.date)}
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {CHARGE_SOURCES[charge.source]}
              </TableCell>
              <TableCell sx={{ overflowWrap: 'anywhere' }}>
                {charge.description}
              </TableCell>
              <TableCell sx={{ width: '35%', overflowWrap: 'anywhere' }}>
                <Typography variant="body2">{charge.waived.reason}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {`${charge.waived.by} · ${formatCreatedDateTime(charge.waived.at)}`}
                </Typography>
              </TableCell>
              <TableCell align="right">
                {charge.amount === null
                  ? 'Price missing'
                  : formatPrice(charge.amount)}
              </TableCell>
              {canVoid && (
                <TableCell>
                  <Button
                    size="small"
                    disabled={processingId === charge.id}
                    aria-label={`Undo waive for ${charge.description}`}
                    onClick={() => undoWaive(charge)}
                  >
                    Undo waive
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default WaivedChargeTable;
