import { usePage, router } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import { useModal } from '@/components/ui/modal';
import { Edit as Pencil, Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import VaccineForm from './partials/create-or-edit';
import { IVaccine, IUnit } from '@/interfaces';
import { Box, Button, Typography } from '@mui/material';
import { useState } from 'react';
import SearchBar from '@/components/common/search-bar';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
  type GridPaginationModel,
} from '@mui/x-data-grid';
interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}
const Vaccine = () => {
  const { openModal, closeModal, openAlert } = useModal();
  const { can } = usePermissions();
  const {
    vaccines,
    search: searchProp,
    units,
  } = usePage<{
    vaccines: PaginatedData<IVaccine>;
    search: string | null;
    units: IUnit[];
  }>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/vaccines',
    searchProp,
    onBeforeNavigate: () =>
      setPaginationModel((prev) => ({ ...prev, page: 0 })),
  });
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: Math.max(vaccines.current_page - 1, 0),
    pageSize: vaccines.per_page,
  });
  const handleCreate = () => {
    openModal({
      title: 'New Vaccine',
      content: <VaccineForm units={units} onClose={() => closeModal()} />,
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };
  const handleEdit = (vaccine: IVaccine) => {
    openModal({
      title: 'Edit {{name}}'.replace('{{name}}', String(vaccine.name)),
      content: (
        <VaccineForm
          vaccine={vaccine}
          units={units}
          onClose={() => closeModal()}
        />
      ),
      config: { preventClickAway: true, maxWidth: '4xl', scroll: 'body' },
    });
  };
  const handleDelete = (vaccine: IVaccine) => {
    openAlert({
      message: 'Delete this vaccine?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(`/vaccines/${vaccine.id}`),
    });
  };
  const handlePaginationChange = (model: GridPaginationModel) => {
    setPaginationModel(model);
    router.get(
      '/vaccines',
      {
        ...(searchProp ? { search: searchProp } : {}),
        page: model.page + 1,
        per_page: model.pageSize,
      },
      { preserveState: true },
    );
  };
  const columns: GridColDef<IVaccine>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
      sortable: false,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 2,
      minWidth: 240,
      sortable: false,
    },
    {
      field: 'created_at',
      headerName: 'Created Date',
      width: 200,
      sortable: false,
      renderCell: (params) => formatCreatedDateTime(params.row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Action',
      width: 150,
      getActions: (params) =>
        [
          can('update_vaccine') && (
            <GridActionsCellItem
              key={`edit-${params.id}`}
              icon={<Pencil sx={{ color: 'info.main' }} />}
              label={'Edit'}
              onClick={() => handleEdit(params.row)}
              showInMenu={false}
            />
          ),
          can('delete_vaccine') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<DeleteIcon sx={{ color: 'error.main' }} />}
              label={'Delete'}
              onClick={() => handleDelete(params.row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];
  const { data, total } = vaccines;
  const pageSizeOptions = [...new Set([vaccines.per_page, 10, 25, 50])].sort(
    (a, b) => a - b,
  );
  return (
    <>
      <Head title={'Vaccine List'} />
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
          <Typography variant="h5">{'Vaccine List'}</Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <SearchBar
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={'Search vaccine'}
            />
            {can('create_vaccine') && (
              <Button
                onClick={handleCreate}
                variant="contained"
                startIcon={<Plus sx={{ fontSize: 16 }} />}
              >
                {'New Vaccine'}
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={data}
            columns={columns}
            paginationMode="server"
            rowCount={total}
            paginationModel={paginationModel}
            onPaginationModelChange={handlePaginationChange}
            pageSizeOptions={pageSizeOptions}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};
export default Vaccine;
