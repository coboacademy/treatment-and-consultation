import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPagination, IUnit, IVaccine } from '@/interfaces';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';
import VaccineForm from './partials/create-or-edit';

type Props = {
  vaccines: IPagination<IVaccine>;
  search: string | null;
  units: Pick<IUnit, 'id' | 'name'>[];
};

const VaccineList = ({ vaccines, search, units }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('vaccines.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openVaccineForm = (vaccine?: IVaccine) => {
    openModal({
      title: vaccine ? `Edit ${vaccine.name}` : 'New Vaccine',
      content: <VaccineForm vaccine={vaccine} units={units} />,
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  const handleDelete = (vaccine: IVaccine) => {
    openAlert({
      message: `Delete ${vaccine.name}?`,
      description:
        'Patient vaccination records, lots and package items that use this vaccine are deleted too. This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete vaccine',
      onConfirm: () =>
        router.delete(route('vaccines.destroy', vaccine.id)),
    });
  };

  const columns: GridColDef<IVaccine>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 220,
    },
    {
      field: 'price',
      headerName: 'Price',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
        row.price === null ? null : formatPrice(row.price),
    },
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
          can('update_vaccine') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openVaccineForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_vaccine') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${row.name}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Vaccine List" />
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
          <Typography variant="h5">Vaccine List</Typography>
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
              placeholder="Search vaccines"
            />
            {can('create_vaccine') && (
              <Button
                onClick={() => openVaccineForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Vaccine
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={vaccines.data}
            columns={columns}
            rowCount={vaccines.total}
            paginationMode="server"
            paginationModel={{
              page: vaccines.current_page - 1,
              pageSize: vaccines.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[vaccines.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default VaccineList;
