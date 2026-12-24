import { DataGrid, type GridColDef } from '@mui/x-data-grid';

import { usePagination } from '@/hooks/use-pagination';
import type { IMedicine, IPagination, IMedicineBatch } from '@/interfaces';
import { getExpiryText, getStockLabel } from '@/utils/format';

type Props = {
  medicine: IMedicine;
  batches: IPagination<IMedicineBatch>;
};

const BatchList = ({ medicine, batches }: Props) => {
  const { id, unit } = medicine;
  const handlePaginationModelChange = usePagination({
    route: route('medicines.show', id),
  });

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
        row.unit_cost === null ? null : `$${row.unit_cost}`,
    },
    {
      field: 'remaining_quantity',
      headerName: 'Remaining',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
        getStockLabel({ stock_quantity: row.remaining_quantity, unit }),
    },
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
