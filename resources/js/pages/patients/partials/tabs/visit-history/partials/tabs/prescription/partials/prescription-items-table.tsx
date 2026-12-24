import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';

import type { IPrescriptionItemFormData } from '@/interfaces';

import PrescriptionUsage from './prescription-usage';

type Props = {
  items: (IPrescriptionItemFormData & { id: string })[];
  isEditing: boolean;
  onEditItem: (index: number) => void;
};

const PrescriptionItemsTable = ({ items, isEditing, onEditItem }: Props) => {
  return (
    <TableContainer sx={{ flex: 1 }}>
      <Table
        sx={{
          borderCollapse: 'collapse',
          '& .MuiTableCell-root': { border: 1, borderColor: 'divider' },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell width="5%" align="center">
              No.
            </TableCell>
            <TableCell width="30%">Medicine Name</TableCell>
            <TableCell width="10%">Quantity</TableCell>
            <TableCell width="40%">Usage</TableCell>
            <TableCell width="10%">Days</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item, index) => (
            <TableRow
              key={item.id}
              hover={isEditing}
              sx={isEditing ? { cursor: 'pointer' } : undefined}
              onClick={isEditing ? () => onEditItem(index) : undefined}
            >
              <TableCell align="center">{index + 1}</TableCell>
              <TableCell>{item.medicine?.name}</TableCell>
              <TableCell>
                {item.quantity} {item.unit?.name}
              </TableCell>
              <TableCell>
                <PrescriptionUsage
                  doses={item}
                  unitName={item.unit?.name}
                  instruction={item.instruction?.label}
                  notes={item.notes}
                />
              </TableCell>
              <TableCell>{item.numberOfDay}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default PrescriptionItemsTable;
