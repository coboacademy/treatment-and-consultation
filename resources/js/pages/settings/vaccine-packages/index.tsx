import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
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
import type { IPagination, IVaccine, IVaccinePackage } from '@/interfaces';
import { formatPrice } from '@/utils/format';

import VaccinePackageForm from './partials/vaccine-package-form';

type Props = {
  packages: IPagination<IVaccinePackage>;
  search: string | null;
  vaccines: Pick<IVaccine, 'id' | 'name'>[];
};

const VaccinePackageList = ({ packages, search, vaccines }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('settings.vaccine-packages.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openVaccinePackageForm = (vaccinePackage?: IVaccinePackage) => {
    openModal({
      title: vaccinePackage
        ? `Edit ${vaccinePackage.name}`
        : 'New Vaccine Package',
      content: (
        <VaccinePackageForm
          vaccinePackage={vaccinePackage}
          vaccines={vaccines}
        />
      ),
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  const handleDelete = (vaccinePackage: IVaccinePackage) => {
    openAlert({
      message: `Delete ${vaccinePackage.name}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete vaccine package',
      onConfirm: () =>
        router.delete(
          route('settings.vaccine-packages.destroy', vaccinePackage.id),
        ),
    });
  };

  const columns: GridColDef<IVaccinePackage>[] = [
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
      minWidth: 200,
    },
    {
      field: 'price',
      headerName: 'Price',
      flex: 1,
      minWidth: 100,
      valueGetter: (_value, row) => formatPrice(row.price),
    },
    {
      field: 'validity_days',
      headerName: 'Validity (Days)',
      flex: 1,
      minWidth: 130,
    },
    {
      field: 'items',
      headerName: 'Package Items',
      flex: 2,
      minWidth: 240,
      renderCell: ({ row }) => (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
          {row.items.map((item) => (
            <Chip
              key={item.vaccine_id}
              size="small"
              label={`${item.vaccine?.name ?? item.vaccine_id} × ${item.doses}`}
            />
          ))}
        </Stack>
      ),
    },
    {
      field: 'is_active',
      headerName: 'Status',
      flex: 1,
      minWidth: 100,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          color={row.is_active ? 'success' : 'default'}
          label={row.is_active ? 'Active' : 'Inactive'}
        />
      ),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('update_vaccine_package') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openVaccinePackageForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_vaccine_package') && (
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
      <Head title="Vaccine Package List" />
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
          <Typography variant="h5">Vaccine Package List</Typography>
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
              placeholder="Search vaccine packages"
            />
            {can('create_vaccine_package') && (
              <Button
                onClick={() => openVaccinePackageForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Vaccine Package
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={packages.data}
            columns={columns}
            rowCount={packages.total}
            paginationMode="server"
            paginationModel={{
              page: packages.current_page - 1,
              pageSize: packages.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[packages.per_page]}
            getRowHeight={() => 'auto'}
            disableRowSelectionOnClick
            sx={{
              height: '100%',
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                minHeight: 44,
                py: 1,
              },
            }}
          />
        </Box>
      </Box>
    </>
  );
};

export default VaccinePackageList;
