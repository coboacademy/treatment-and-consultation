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
import type { IPagination, IPermissionGroup, IRole } from '@/interfaces';
import RoleForm from './partials/create-or-edit';

type Props = {
  roles: IPagination<IRole>;
  permissionGroups: IPermissionGroup[];
  search: string | null;
};

const RoleList = ({ roles, permissionGroups, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const indexUrl = route('settings.roles.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openRoleForm = (role?: IRole) => {
    openModal({
      title: role ? `Edit ${role.name}` : 'New Role',
      content: <RoleForm role={role} permissionGroups={permissionGroups} />,
      config: { preventClickAway: true, maxWidth: '5xl', scroll: 'body' },
    });
  };

  const handleDelete = (role: IRole) => {
    openAlert({
      message: 'Delete Role',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(route('settings.roles.destroy', role.id)),
    });
  };

  const columns: GridColDef<IRole>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
    },
    {
      field: 'permissions',
      headerName: 'Permissions',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) =>
        row.is_admin ? 'Full access' : row.permissions.length,
    },
    {
      field: 'users_count',
      headerName: 'Users',
      flex: 1,
      minWidth: 120,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) => {
        if (row.is_admin) return [];

        return [
          <GridActionsCellItem
            key={`edit-${row.id}`}
            icon={<Edit sx={{ color: 'info.main' }} />}
            label={`Edit ${row.name}`}
            onClick={() => openRoleForm(row)}
            showInMenu={false}
          />,
          <GridActionsCellItem
            key={`delete-${row.id}`}
            icon={<Delete sx={{ color: 'error.main' }} />}
            label={`Delete ${row.name}`}
            onClick={() => handleDelete(row)}
            showInMenu={false}
          />,
        ];
      },
    },
  ];

  return (
    <>
      <Head title="Roles" />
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
          <Typography variant="h5">Roles</Typography>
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
              placeholder="Search roles"
            />
            <Button
              onClick={() => openRoleForm()}
              variant="contained"
              startIcon={<Add sx={{ fontSize: 16 }} />}
            >
              New Role
            </Button>
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={roles.data}
            columns={columns}
            rowCount={roles.total}
            paginationMode="server"
            paginationModel={{
              page: roles.current_page - 1,
              pageSize: roles.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[roles.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default RoleList;
