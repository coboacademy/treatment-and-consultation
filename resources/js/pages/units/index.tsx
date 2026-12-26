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
import type { IPagination, IUnit } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import UnitForm from './partials/create-or-edit';

type Props = {
  units: IPagination<IUnit>;
  dosageForms: Array<{ id: number; name: string }>;
  search: string | null;
};

const UnitList = ({ units, dosageForms, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('settings.units.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openUnitForm = (unit?: IUnit) => {
    openModal({
      title: unit ? `Edit ${unit.name}` : 'New Unit',
      content: <UnitForm unit={unit} dosageForms={dosageForms} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleDelete = (unit: IUnit) => {
    openAlert({
      message: 'Delete Unit',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(route('settings.units.destroy', unit.id)),
    });
  };

  const columns: GridColDef<IUnit>[] = [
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
          can('update_unit') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openUnitForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_unit') && (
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
      <Head title="Units" />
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
          <Typography variant="h5">Units</Typography>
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
              placeholder="Search units"
            />
            {can('create_unit') && (
              <Button
                onClick={() => openUnitForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Unit
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={units.data}
            columns={columns}
            rowCount={units.total}
            paginationMode="server"
            paginationModel={{
              page: units.current_page - 1,
              pageSize: units.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[units.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default UnitList;
