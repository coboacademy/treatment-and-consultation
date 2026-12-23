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
import type { IMedicationRoute, IPagination } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import MedicationRouteForm from './partials/create-or-edit';

type Props = {
  medicationRoutes: IPagination<IMedicationRoute>;
  search: string | null;
};

const MedicationRouteList = ({ medicationRoutes, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('routes.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openMedicationRouteForm = (medicationRoute?: IMedicationRoute) => {
    openModal({
      title: medicationRoute ? `Edit ${medicationRoute.name}` : 'New Route',
      content: <MedicationRouteForm medicationRoute={medicationRoute} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleDelete = (medicationRoute: IMedicationRoute) => {
    openAlert({
      message: 'Delete Route',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(route('routes.destroy', medicationRoute.id)),
    });
  };

  const columns: GridColDef<IMedicationRoute>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 220,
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
          can('update_medication_route') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openMedicationRouteForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_medication_route') && (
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
      <Head title="Routes" />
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
          <Typography variant="h5">Routes</Typography>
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
              placeholder="Search routes"
            />
            {can('create_medication_route') && (
              <Button
                onClick={() => openMedicationRouteForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Route
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={medicationRoutes.data}
            columns={columns}
            rowCount={medicationRoutes.total}
            paginationMode="server"
            paginationModel={{
              page: medicationRoutes.current_page - 1,
              pageSize: medicationRoutes.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[medicationRoutes.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default MedicationRouteList;
