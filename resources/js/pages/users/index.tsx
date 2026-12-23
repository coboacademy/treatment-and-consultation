import { Head, router } from '@inertiajs/react';
import { Add, Edit, HowToReg, PersonOff } from '@mui/icons-material';
import { Box, Button, Chip, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import type { IPagination, IUserAccount, IUserRole } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import UserForm from './partials/create-or-edit';

type Props = {
  users: IPagination<IUserAccount>;
  roles: IUserRole[];
  search: string | null;
};

const UserList = ({ users, roles, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const indexUrl = route('settings.users.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openUserForm = (user?: IUserAccount) => {
    openModal({
      title: user ? `Edit Roles of ${user.name}` : 'New User',
      content: <UserForm user={user} roles={roles} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const updateStatus = (user: IUserAccount, isActive: boolean) =>
    router.patch(route('settings.users.status', user.id), {
      is_active: isActive,
    });

  const handleDeactivate = (user: IUserAccount) => {
    openAlert({
      message: `Deactivate ${user.name}?`,
      description:
        'They will be signed out and cannot log in until you activate them again. Their records are kept.',
      variant: 'warning',
      confirmLabel: 'Deactivate',
      onConfirm: () => updateStatus(user, false),
    });
  };

  const columns: GridColDef<IUserAccount>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1,
      minWidth: 220,
    },
    {
      field: 'roles',
      headerName: 'Roles',
      flex: 1,
      minWidth: 200,
      valueGetter: (_value, row) =>
        row.roles.map((role) => role.name).join(', ') || 'No role',
    },
    {
      field: 'is_active',
      headerName: 'Status',
      width: 130,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          label={row.is_active ? 'Active' : 'Deactivated'}
          color={row.is_active ? 'success' : 'default'}
        />
      ),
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
      getActions: ({ row }) => [
        <GridActionsCellItem
          key={`edit-${row.id}`}
          icon={<Edit sx={{ color: 'info.main' }} />}
          label={`Edit roles of ${row.name}`}
          onClick={() => openUserForm(row)}
          showInMenu={false}
        />,
        row.is_active ? (
          <GridActionsCellItem
            key={`deactivate-${row.id}`}
            icon={<PersonOff sx={{ color: 'error.main' }} />}
            label={`Deactivate ${row.name}`}
            onClick={() => handleDeactivate(row)}
            showInMenu={false}
          />
        ) : (
          <GridActionsCellItem
            key={`activate-${row.id}`}
            icon={<HowToReg sx={{ color: 'success.main' }} />}
            label={`Activate ${row.name}`}
            onClick={() => updateStatus(row, true)}
            showInMenu={false}
          />
        ),
      ],
    },
  ];

  return (
    <>
      <Head title="Users" />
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
          <Typography variant="h5">Users</Typography>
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
              placeholder="Search users"
            />
            <Button
              onClick={() => openUserForm()}
              variant="contained"
              startIcon={<Add sx={{ fontSize: 16 }} />}
            >
              New User
            </Button>
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={users.data}
            columns={columns}
            rowCount={users.total}
            paginationMode="server"
            paginationModel={{
              page: users.current_page - 1,
              pageSize: users.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[users.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default UserList;
