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
import type { IPagination, ISupplier } from '@/interfaces';
import { formatPhoneNumber } from '@/utils/format';
import SupplierForm from './partials/create-or-edit';

type Props = {
  suppliers: IPagination<ISupplier>;
  search: string | null;
};

const SupplierList = ({ suppliers, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('settings.suppliers.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openSupplierForm = (supplier?: ISupplier) => {
    openModal({
      title: supplier ? `Edit ${supplier.name}` : 'New Supplier',
      content: <SupplierForm supplier={supplier} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleDelete = (supplier: ISupplier) => {
    openAlert({
      message: `Delete ${supplier.name}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete supplier',
      onConfirm: () => router.delete(route('settings.suppliers.destroy', supplier.id)),
    });
  };

  const columns: GridColDef<ISupplier>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
    },
    {
      field: 'phone_number',
      headerName: 'Phone',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) => formatPhoneNumber(row.phone_number),
    },
    {
      field: 'address',
      headerName: 'Address',
      flex: 1,
      minWidth: 220,
    },
    {
      field: 'notes',
      headerName: 'Notes',
      flex: 1,
      minWidth: 220,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('update_supplier') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openSupplierForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_supplier') && (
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
      <Head title="Suppliers" />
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
          <Typography variant="h5">Suppliers</Typography>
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
              placeholder="Search suppliers"
            />
            {can('create_supplier') && (
              <Button
                onClick={() => openSupplierForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Supplier
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={suppliers.data}
            columns={columns}
            rowCount={suppliers.total}
            paginationMode="server"
            paginationModel={{
              page: suppliers.current_page - 1,
              pageSize: suppliers.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[suppliers.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default SupplierList;
