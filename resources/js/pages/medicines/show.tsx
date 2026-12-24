import { Head, Link } from '@inertiajs/react';
import { Add, ArrowBack } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';

import { useModal } from '@/components/ui/modal';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicine, IMedicineBatch, IPagination } from '@/interfaces';
import { formatDate, formatPrice, getStockLabel } from '@/utils/format';
import OpeningStockForm from './partials/opening-stock';

type Props = {
  medicine: IMedicine;
  batches: IPagination<IMedicineBatch>;
};

const getExpiryText = ({ expiry_date, is_expired }: IMedicineBatch) => {
  if (!expiry_date) {
    return 'Unknown';
  }

  const date = formatDate(expiry_date);

  return is_expired ? `${date} (Expired)` : date;
};

const MedicineShow = ({ medicine, batches }: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const { label, unit, unit_price, stock_quantity, expired_quantity } =
    medicine;

  const handlePaginationModelChange = usePagination({
    route: route('medicines.show', medicine.id),
  });

  const openOpeningStockForm = () => {
    openModal({
      title: `Add opening stock of ${label}`,
      content: <OpeningStockForm medicine={medicine} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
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
    <>
      <Head title="Medicine Detail" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="h5" component="h1">
            {label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {can('view_medicine') && (
              <Button
                component={Link as React.ElementType}
                href={route('medicines.index')}
                variant="outlined"
                color="secondary"
                startIcon={<ArrowBack sx={{ fontSize: 16 }} />}
              >
                Back
              </Button>
            )}
            {can('adjust_stock') && (
              <Button
                onClick={openOpeningStockForm}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                Opening Stock
              </Button>
            )}
          </Box>
        </Box>

        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'fit-content(40%) 1fr',
            columnGap: 3,
            rowGap: 1,
            my: 3,
            typography: 'body2',
            '& dt': { color: 'text.secondary' },
            '& dd': { m: 0 },
          }}
        >
          <dt>In stock</dt>
          <dd>{getStockLabel({ stock_quantity, unit })}</dd>
          <dt>Expired</dt>
          <dd>{getStockLabel({ stock_quantity: expired_quantity, unit })}</dd>
          <dt>Unit price</dt>
          <dd>{unit_price === null ? '—' : formatPrice(unit_price)}</dd>
        </Box>

        <Typography variant="h6" component="h2">
          Batches
        </Typography>
        <Box sx={{ flex: 1, mt: 2, minHeight: 0 }}>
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
        </Box>
      </Box>
    </>
  );
};

export default MedicineShow;
