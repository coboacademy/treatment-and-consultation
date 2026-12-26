import { Delete, MedicationLiquidOutlined } from '@mui/icons-material';
import {
  IconButton,
  Paper,
  Stack,
  TextField,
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
  labelledBy: string;
  items: CartItem[];
  isProcessing: boolean;
  getStockQuantity: (medicineId: number) => number;
  onQuantityChange: (medicineId: number, quantity: number) => void;
  onRemove: (medicineId: number) => void;
};

const DispensingCartTable = ({
  labelledBy,
  items,
  isProcessing,
  getStockQuantity,
  onQuantityChange,
  onRemove,
}: Props) => {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table
        size="small"
        aria-labelledby={labelledBy}
        sx={{
          '& th, & td': { px: { xs: 1, sm: 2 } },
          '& tbody tr:last-child td': { borderBottom: 0 },
        }}
      >
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            <TableCell scope="col" sx={{ width: { md: '50%' } }}>
              Medicine
            </TableCell>
            <TableCell scope="col" sx={{ width: { md: '20%' } }}>
              Quantity
            </TableCell>
            <TableCell scope="col">Unit</TableCell>
            <TableCell scope="col" align="right">
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} align="center">
                <Stack
                  spacing={1}
                  sx={{ alignItems: 'center', color: 'text.secondary', py: 3 }}
                >
                  <MedicationLiquidOutlined fontSize="small" />
                  <Typography variant="body2">
                    No medicines added yet.
                  </Typography>
                </Stack>
              </TableCell>
            </TableRow>
          )}
          {items.map((item) => (
            <TableRow key={item.medicine_id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>
                <TextField
                  aria-label={`Quantity of ${item.name}`}
                  size="small"
                  value={item.quantity}
                  type="number"
                  variant="outlined"
                  disabled={isProcessing}
                  error={item.quantity > getStockQuantity(item.medicine_id)}
                  slotProps={{
                    htmlInput: {
                      min: 0.01,
                      max: getStockQuantity(item.medicine_id),
                      step: 0.01,
                    },
                  }}
                  onChange={(event) => {
                    const quantity = Number(event.target.value);

                    if (
                      event.target.value !== '' &&
                      Number.isFinite(quantity)
                    ) {
                      onQuantityChange(item.medicine_id, quantity);
                    }
                  }}
                />
              </TableCell>
              <TableCell>{item.unit_name ?? '—'}</TableCell>
              <TableCell align="right">
                <IconButton
                  size="small"
                  color="error"
                  disabled={isProcessing}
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
