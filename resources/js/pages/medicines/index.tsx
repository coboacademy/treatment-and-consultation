import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { STOCK_WARNING } from '@/config/status-badges';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IDosageForm,
  IMedicine,
  IPagination,
  IUnit,
  StockWarning,
} from '@/interfaces';
import { formatCreatedDateTime, getStockLabel } from '@/utils/format';
import MedicineForm from './partials/create-or-edit';

type Props = {
  medicines: IPagination<IMedicine>;
  units: Pick<IUnit, 'id' | 'name'>[];
  dosageForms: Pick<IDosageForm, 'id' | 'name'>[];
  search: string | null;
  warning: StockWarning | null;
};

const renderOptionalText = ({
  value,
}: GridRenderCellParams<IMedicine, string | null>) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );

const UNIT_COLUMN: GridColDef<IMedicine> = {
  field: 'unit',
  headerName: 'Unit',
  flex: 1,
  minWidth: 100,
  valueGetter: (_value, row) => row.unit?.name ?? null,
  renderCell: renderOptionalText,
};

const STOCK_COLUMN: GridColDef<IMedicine> = {
  field: 'stock_quantity',
  headerName: 'Stock',
  flex: 1.6,
  minWidth: 160,
  valueGetter: (_value, row) => getStockLabel(row),
  renderCell: ({ row, value }) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 0.5,
        py: 1,
      }}
    >
      <Box component="span" sx={{ whiteSpace: 'normal' }}>
        {value}
      </Box>
      {row.stock_warnings?.includes('low') && (
        <Chip
          size="small"
          label={STOCK_WARNING.low.label}
          sx={STOCK_WARNING.low.sx}
        />
      )}
    </Box>
  ),
};

const getRowHeight = () => 'auto' as const;

const MedicineList = ({
  medicines,
  units,
  dosageForms,
  search,
  warning,
}: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('medicines.index');
  const filters = warning ? { warning } : undefined;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
    extraParams: filters,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
    extraParams: filters,
  });

  const handleWarningChange = (value: string) => {
    router.get(
      indexUrl,
      {
        ...(searchTerm && { search: searchTerm }),
        ...(value && { warning: value }),
      },
      { preserveState: true, replace: true },
    );
  };

  const openMedicineForm = (medicine?: IMedicine) => {
    openModal({
      title: medicine ? `Edit ${medicine.label}` : 'New Medicine',
      content: (
        <MedicineForm
          medicine={medicine}
          units={units}
          dosageForms={dosageForms}
        />
      ),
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
      flex: 2.2,
      minWidth: 180,
    },
    {
      field: 'strength',
      headerName: 'Strength',
      flex: 1,
      minWidth: 90,
      renderCell: renderOptionalText,
    },
    {
      field: 'dosage_form',
      headerName: 'Dosage Form',
      flex: 1.2,
      minWidth: 115,
    },
    ...(can('view_stock') ? [] : [UNIT_COLUMN]),
    {
      field: 'unit_price',
      headerName: 'Unit Price',
      flex: 1,
      minWidth: 95,
      valueGetter: (_value, row) =>
        row.unit_price != null ? `$${Number(row.unit_price).toFixed(2)}` : null,
      renderCell: renderOptionalText,
    },
    ...(can('view_stock') ? [STOCK_COLUMN] : []),
    {
      field: 'created_at',
      headerName: 'Created',
      flex: 1.4,
      minWidth: 150,
      valueGetter: (_value, row) => formatCreatedDateTime(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 110,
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
            {can('view_stock') && (
              <TextField
                select
                value={warning ?? ''}
                onChange={(e) => handleWarningChange(e.target.value)}
                slotProps={{
                  select: { displayEmpty: true },
                  htmlInput: { 'aria-label': 'Filter by stock warning' },
                }}
                sx={{ width: 160 }}
              >
                <MenuItem value="">All stock</MenuItem>
                {Object.entries(STOCK_WARNING).map(([value, { label }]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            )}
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
            getRowHeight={can('view_stock') ? getRowHeight : undefined}
            rowCount={medicines.total}
            paginationMode="server"
            paginationModel={{
              page: medicines.current_page - 1,
              pageSize: medicines.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[medicines.per_page]}
            disableRowSelectionOnClick
            sx={{
              height: '100%',
              '& .MuiDataGrid-row--dynamicHeight .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                minHeight: 44,
              },
            }}
          />
        </Box>
      </Box>
    </>
  );
};

export default MedicineList;
