import { Link as InertiaLink } from '@inertiajs/react';
import { Link } from '@mui/material';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';

import { usePagination } from '@/hooks/use-pagination';
import {
  STOCK_ADJUSTMENT_REASONS,
  type IMedicine,
  type IPagination,
  type IStockMovement,
  type StockMovementType,
} from '@/interfaces';
import {
  formatCreatedDateTime,
  getExpiryText,
  getStockLabel,
} from '@/utils/format';

type Props = {
  medicine: IMedicine;
  movements: IPagination<IStockMovement>;
};

const MOVEMENT_TYPES: Record<StockMovementType, string> = {
  opening: 'Opening stock',
  purchase: 'Purchase',
  purchase_void: 'Purchase voided',
  dispensing: 'Dispensed',
  dispensing_return: 'Dispensing deleted',
  adjustment: 'Adjustment',
};

const getQuantityText = (
  { quantity }: IStockMovement,
  unit: IMedicine['unit'],
) => {
  const label = getStockLabel({ stock_quantity: quantity, unit });

  return quantity > 0 ? `+${label}` : label;
};

const getReasonText = ({ reason, note }: IStockMovement) => {
  const label = STOCK_ADJUSTMENT_REASONS.find(
    ({ value }) => value === reason,
  )?.label;

  return [label, note].filter(Boolean).join(': ');
};

const renderSource = ({ row }: GridRenderCellParams<IStockMovement>) => {
  if (!row.source) {
    return null;
  }

  const { id, patient } = row.source;

  if (row.type === 'purchase' || row.type === 'purchase_void') {
    return (
      <Link
        component={InertiaLink as React.ElementType}
        href={route('purchases.show', id)}
      >
        {`Purchase #${id}`}
      </Link>
    );
  }

  const label = `Dispensing #${id}`;

  if (!patient) {
    return label;
  }

  const text = `${label}: ${patient.name}`;

  if (!patient.visit_id) {
    return text;
  }

  return (
    <Link
      component={InertiaLink as React.ElementType}
      href={route('patients.show', {
        patient: patient.id,
        section: 'visit-history',
        visit: patient.visit_id,
        tab: 'dispensing',
      })}
    >
      {text}
    </Link>
  );
};

const StockHistory = ({ medicine, movements }: Props) => {
  const { id, unit } = medicine;
  const handlePaginationModelChange = usePagination({
    route: route('medicines.show', id),
    extraParams: { tab: 'history' },
  });

  const columns: GridColDef<IStockMovement>[] = [
    {
      field: 'created_at',
      headerName: 'Date',
      flex: 1,
      minWidth: 145,
      valueGetter: (_value, row) => formatCreatedDateTime(row.created_at),
    },
    {
      field: 'type',
      headerName: 'Type',
      flex: 1,
      minWidth: 165,
      valueGetter: (_value, row) => MOVEMENT_TYPES[row.type],
    },
    {
      field: 'quantity',
      headerName: 'Quantity',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) => getQuantityText(row, unit),
    },
    {
      field: 'batch_number',
      headerName: 'Batch',
      flex: 1,
      minWidth: 90,
    },
    {
      field: 'expiry_date',
      headerName: 'Expiry Date',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) => getExpiryText(row),
    },
    {
      field: 'user',
      headerName: 'Person',
      flex: 1,
      minWidth: 115,
    },
    {
      field: 'reason',
      headerName: 'Reason',
      flex: 2,
      minWidth: 180,
      valueGetter: (_value, row) => getReasonText(row),
    },
    {
      field: 'source',
      headerName: 'Source',
      flex: 2,
      minWidth: 225,
      renderCell: renderSource,
    },
  ];

  return (
    <DataGrid
      rows={movements.data}
      columns={columns}
      rowCount={movements.total}
      paginationMode="server"
      paginationModel={{
        page: movements.current_page - 1,
        pageSize: movements.per_page,
      }}
      onPaginationModelChange={handlePaginationModelChange}
      pageSizeOptions={[movements.per_page]}
      disableRowSelectionOnClick
      disableColumnSorting
      disableColumnFilter
      localeText={{ noRowsLabel: 'No stock changes yet' }}
      sx={{ height: '100%' }}
    />
  );
};

export default StockHistory;
