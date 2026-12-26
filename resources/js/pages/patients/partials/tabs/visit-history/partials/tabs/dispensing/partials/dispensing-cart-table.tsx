import { Delete } from '@mui/icons-material';
import {
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import type { IMedicineDispensingItem } from '@/interfaces';

export type CartItem = IMedicineDispensingItem & {
  name: string;
  unit_name: string | null;
};

type Props = {
  items: CartItem[];
  onRemove: (medicineId: number) => void;
};

const DispensingCartTable = ({ items, onRemove }: Props) => {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ mt: 3 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, bgcolor: 'action.hover' }}>
              Medicine
            </TableCell>
            <TableCell
              align="right"
              sx={{ fontWeight: 600, bgcolor: 'action.hover' }}
            >
              Quantity
            </TableCell>
            <TableCell sx={{ fontWeight: 600, bgcolor: 'action.hover' }}>
              Unit
            </TableCell>
            <TableCell
              align="right"
              sx={{ fontWeight: 600, bgcolor: 'action.hover' }}
            >
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', py: 1 }}
                >
                  No medicines added yet.
                </Typography>
              </TableCell>
            </TableRow>
          )}
          {items.map((item) => (
            <TableRow key={item.medicine_id}>
              <TableCell>{item.name}</TableCell>
              <TableCell align="right">{item.quantity}</TableCell>
              <TableCell>{item.unit_name ?? '—'}</TableCell>
              <TableCell align="right">
                <IconButton
                  size="small"
                  color="error"
                  aria-label={`Remove ${item.name} from cart`}
                  onClick={() => onRemove(item.medicine_id)}
                >
                  <Delete fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default DispensingCartTable;
