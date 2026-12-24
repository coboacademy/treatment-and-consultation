import { Head, Link, router } from '@inertiajs/react';
import { Add, Visibility } from '@mui/icons-material';
import { Box, Button, Chip, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { PAYMENT_STATUS } from '@/config/status-badges';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPagination, IPurchaseListItem } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

type Props = {
  purchases: IPagination<IPurchaseListItem>;
  search: string | null;
};

const COLUMNS: GridColDef<IPurchaseListItem>[] = [
  {
    field: 'id',
    headerName: 'No.',
    width: 75,
    valueGetter: (_value, row) => `#${row.id}`,
  },
  {
    field: 'received_date',
    headerName: 'Received Date',
    flex: 1,
    minWidth: 155,
    valueGetter: (_value, row) => formatDate(row.received_date),
  },
  {
    field: 'supplier',
    headerName: 'Supplier',
    flex: 2,
    minWidth: 150,
  },
  {
    field: 'invoice_number',
    headerName: 'Supplier Invoice',
    flex: 1,
    minWidth: 175,
  },
  {
    field: 'lines_count',
    headerName: 'Lines',
    width: 90,
  },
  {
    field: 'total',
    headerName: 'Total',
    flex: 1,
    minWidth: 95,
    valueGetter: (_value, row) => formatPrice(row.total),
  },
  {
    field: 'created_by',
    headerName: 'Recorded By',
    flex: 1,
    minWidth: 150,
  },
  {
    field: 'status',
    headerName: 'Status',
    flex: 2,
    minWidth: 155,
    renderCell: ({ row }) =>
      row.voided && (
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1, height: '100%' }}
        >
          <Chip
            label={PAYMENT_STATUS.Void.label}
            size="small"
            sx={PAYMENT_STATUS.Void.sx}
          />
          <Typography
            variant="body2"
            noWrap
            title={row.voided.reason}
            sx={{ minWidth: 0 }}
          >
            {row.voided.reason}
          </Typography>
        </Box>
      ),
  },
  {
    field: 'actions',
    type: 'actions',
    headerName: 'Actions',
    width: 100,
    getActions: ({ row }) => [
      <GridActionsCellItem
        key={`view-${row.id}`}
        icon={<Visibility sx={{ color: 'text.secondary' }} />}
        label={`View purchase #${row.id}`}
        onClick={() => router.visit(route('purchases.show', row.id))}
        showInMenu={false}
      />,
    ],
  },
];

const PurchaseList = ({ purchases, search }: Props) => {
  const { can } = usePermissions();
  const indexUrl = route('purchases.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  return (
    <>
      <Head title="Purchases" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="h5" component="h1">
            Purchases
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <SearchBar
              sx={{ width: 350 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search supplier or invoice number"
            />
            {can('receive_purchase') && (
              <Button
                component={Link as React.ElementType}
                href={route('purchases.create')}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                Receive Purchase
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={purchases.data}
            columns={COLUMNS}
            rowCount={purchases.total}
            paginationMode="server"
            paginationModel={{
              page: purchases.current_page - 1,
              pageSize: purchases.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[purchases.per_page]}
            disableRowSelectionOnClick
            disableColumnSorting
            disableColumnFilter
            localeText={{ noRowsLabel: 'No purchases yet' }}
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default PurchaseList;
