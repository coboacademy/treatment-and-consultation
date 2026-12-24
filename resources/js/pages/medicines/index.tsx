import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicine, IPagination, IUnit } from '@/interfaces';
import { formatCreatedDateTime, getStockLabel } from '@/utils/format';
import MedicineForm from './partials/create-or-edit';

type Props = {
  medicines: IPagination<IMedicine>;
  units: Pick<IUnit, 'id' | 'name'>[];
  search: string | null;
};

const renderOptionalText = ({
  value,
}: GridRenderCellParams<IMedicine, string | null>) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );

const STOCK_COLUMNS: GridColDef<IMedicine>[] = [
  {
    field: 'stock_quantity',
    headerName: 'Stock',
    flex: 1,
    minWidth: 120,
    valueGetter: (_value, row) => getStockLabel(row),
  },
  {
    field: 'expired_quantity',
    headerName: 'Expired',
    flex: 1,
    minWidth: 120,
    valueGetter: (_value, { expired_quantity, unit }) =>
      expired_quantity
        ? getStockLabel({ stock_quantity: expired_quantity, unit })
        : null,
    renderCell: renderOptionalText,
  },
];

const MedicineList = ({ medicines, units, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('medicines.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openMedicineForm = (medicine?: IMedicine) => {
    openModal({
      title: medicine ? `Edit ${medicine.label}` : 'New Medicine',
      content: <MedicineForm medicine={medicine} units={units} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  const handleDelete = (medicine: IMedicine) => {
    openAlert({
      message: `Delete ${medicine.label}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete medicine',
      onConfirm: () => router.delete(route('medicines.destroy', medicine.id)),
    });
  };

  const columns: GridColDef<IMedicine>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'strength',
      headerName: 'Strength',
      flex: 1,
      minWidth: 120,
      renderCell: renderOptionalText,
    },
    {
      field: 'dosage_form',
      headerName: 'Dosage Form',
      flex: 1,
      minWidth: 120,
    },
    {
      field: 'unit',
      headerName: 'Unit',
      flex: 1,
      minWidth: 100,
      valueGetter: (_value, row) => row.unit?.name ?? null,
      renderCell: renderOptionalText,
    },
    {
      field: 'unit_price',
      headerName: 'Unit Price',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
        row.unit_price != null ? `$${Number(row.unit_price).toFixed(2)}` : null,
      renderCell: renderOptionalText,
    },
    ...(can('view_stock') ? STOCK_COLUMNS : []),
    {
      field: 'created_at',
      headerName: 'Created',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => formatCreatedDateTime(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('view_stock') && (
            <GridActionsCellItem
              key={`view-${row.id}`}
              icon={<Visibility sx={{ color: 'text.secondary' }} />}
              label={`View ${row.label}`}
              onClick={() => router.visit(route('medicines.show', row.id))}
              showInMenu={false}
            />
          ),
          can('update_medicine') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.label}`}
              onClick={() => openMedicineForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_medicine') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${row.label}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Medicines" />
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
            Medicines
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
              placeholder="Search medicines"
            />
            {can('create_medicine') && (
              <Button
                onClick={() => openMedicineForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Medicine
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={medicines.data}
            columns={columns}
            rowCount={medicines.total}
            paginationMode="server"
            paginationModel={{
              page: medicines.current_page - 1,
              pageSize: medicines.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[medicines.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default MedicineList;
