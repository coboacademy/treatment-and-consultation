import { usePage, router } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import { useModal } from '@/components/ui/modal';
import { Edit as Pencil, Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import MedicineForm from './partials/create-or-edit';
import { IMedicine, IUnit } from '@/interfaces';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/use-pagination';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePermissions } from '@/hooks/use-permissions';
import SearchBar from '@/components/common/search-bar';
import { formatDate } from '@/utils/format';
import { Box, Typography, Button } from '@mui/material';
interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}
const Medicine = () => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const {
    medicines,
    units,
    search: searchProp,
  } = usePage<{
    medicines: PaginatedData<IMedicine>;
    units: IUnit[];
    search: string | null;
  }>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/medicines',
    searchProp,
  });
  const handlePaginationModelChange = usePagination({
    route: '/medicines',
    search: searchProp,
  });
  const handleCreate = () => {
    openModal({
      title: (
        <Typography variant="h5" sx={{ fontWeight: 'medium' }}>
          {'New Medicine'}
        </Typography>
      ),
      content: <MedicineForm units={units} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const handleEdit = (medicine: IMedicine) => {
    openModal({
      title: 'Edit {{name}}'.replace('{{name}}', String(medicine.name)),
      content: <MedicineForm medicine={medicine} units={units} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const handleDelete = (med: IMedicine) => {
    openAlert({
      message: 'Delete this medicine?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(`/medicines/${med.id}`),
    });
  };
  const columns: GridColDef[] = [
    { field: 'name', headerName: 'Name', flex: 1, minWidth: 150 },
    { field: 'dosage_form', headerName: 'Dosage Form', flex: 1, minWidth: 120 },
    {
      field: 'category',
      headerName: 'Category',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row: IMedicine) => row.category?.name ?? null,
      renderCell: (params: GridRenderCellParams<IMedicine>) =>
        params.value ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'unit',
      headerName: 'Unit',
      flex: 1,
      minWidth: 100,
      valueGetter: (_value, row: IMedicine) => row.unit?.name ?? null,
      renderCell: (params: GridRenderCellParams<IMedicine>) =>
        params.value ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'strength',
      headerName: 'Strength',
      flex: 1,
      minWidth: 120,
    },
    {
      field: 'unit_price',
      headerName: 'Unit Price',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row: IMedicine) =>
        row.unit_price != null ? `$${Number(row.unit_price).toFixed(2)}` : null,
      renderCell: (params: GridRenderCellParams<IMedicine>) =>
        params.value ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'created_at',
      headerName: 'Created Date',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row: IMedicine) => formatDate(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Action',
      width: 120,
      getActions: (params) =>
        [
          can('update_medicine') && (
            <GridActionsCellItem
              key={`edit-${params.id}`}
              icon={<Pencil sx={{ color: 'info.main' }} />}
              label={'Edit {{name}}'.replace(
                '{{name}}',
                String(params.row.name),
              )}
              onClick={() => handleEdit(params.row as IMedicine)}
              showInMenu={false}
            />
          ),
          can('delete_medicine') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<DeleteIcon sx={{ color: 'error.main' }} />}
              label={'Delete {{name}}'.replace(
                '{{name}}',
                String(params.row.name),
              )}
              onClick={() => handleDelete(params.row as IMedicine)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];
  return (
    <>
      <Head title={'Medicines'} />
      <Box
        sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="h5">{'Medicines'}</Typography>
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
              placeholder={'Search medicine'}
            />
            {can('create_medicine') && (
              <Button
                onClick={handleCreate}
                variant="contained"
                startIcon={<Plus sx={{ fontSize: 16 }} />}
              >
                {'New Medicine'}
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
            pageSizeOptions={[20]}
            disableRowSelectionOnClick
            sx={{
              height: '100%',
            }}
          />
        </Box>
      </Box>
    </>
  );
};
export default Medicine;
