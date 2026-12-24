import { Tune } from '@mui/icons-material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import { useModal } from '@/components/ui/modal';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicine, IPagination, IMedicineBatch } from '@/interfaces';
import { formatUnitCost, getExpiryText, getStockLabel } from '@/utils/format';
import StockAdjustmentForm from './stock-adjustment';

type Props = {
  medicine: IMedicine;
  batches: IPagination<IMedicineBatch>;
};

const BatchList = ({ medicine, batches }: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const { id, unit } = medicine;
  const handlePaginationModelChange = usePagination({
    route: route('medicines.show', id),
  });

  const openStockAdjustmentForm = (batch: IMedicineBatch) => {
    openModal({
      title: `Adjust stock of ${medicine.label}`,
      content: <StockAdjustmentForm medicine={medicine} batch={batch} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  const actionColumn: GridColDef<IMedicineBatch> = {
    field: 'actions',
    type: 'actions',
    headerName: 'Actions',
    width: 100,
    getActions: ({ row }) => [
      <GridActionsCellItem
        key={`adjust-${row.id}`}
        icon={<Tune sx={{ color: 'info.main' }} />}
        label={`Adjust batch ${row.batch_number ?? `expiring ${getExpiryText(row)}`}`}
        onClick={() => openStockAdjustmentForm(row)}
        showInMenu={false}
      />,
    ],
  };

  const columns: GridColDef<IMedicineBatch>[] = [
    {
      field: 'batch_number',
      headerName: 'Batch Number',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'expiry_date',
      headerName: 'Expiry Date',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => getExpiryText(row),
    },
    {
      field: 'unit_cost',
      headerName: 'Unit Cost',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
        row.unit_cost === null ? null : formatUnitCost(row.unit_cost),
    },
    {
      field: 'remaining_quantity',
      headerName: 'Remaining',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
        getStockLabel({ stock_quantity: row.remaining_quantity, unit }),
    },
    ...(can('adjust_stock') ? [actionColumn] : []),
  ];

  return (
    <DataGrid
      rows={batches.data}
      columns={columns}
      rowCount={batches.total}
      paginationMode="server"
      paginationModel={{
        page: batches.current_page - 1,
        pageSize: batches.per_page,
      }}
      onPaginationModelChange={handlePaginationModelChange}
      pageSizeOptions={[batches.per_page]}
      disableRowSelectionOnClick
      disableColumnSorting
      disableColumnFilter
      localeText={{ noRowsLabel: 'No batches yet' }}
      sx={{ height: '100%' }}
    />
  );
};

export default BatchList;
