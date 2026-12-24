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
import type { IPagination, IVaccine, IVaccineLot } from '@/interfaces';
import { formatVaccinationDate, formatPrice } from '@/utils/format';

import VaccineLotForm from './partials/vaccine-lot-form';

type Props = {
  lots: IPagination<IVaccineLot>;
  search: string | null;
  vaccines: Pick<IVaccine, 'id' | 'name'>[];
};

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

const getExpiryColor = (expiryDate: string) => {
  const daysLeft = Math.ceil(
    (new Date(expiryDate).getTime() - Date.now()) / MILLISECONDS_PER_DAY,
  );

  if (daysLeft < 0) return 'error';

  return daysLeft <= 30 ? 'warning' : 'default';
};

const VaccineInventory = ({ lots, search, vaccines }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('vaccination.inventory.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openVaccineLotForm = (lot?: IVaccineLot) => {
    openModal({
      title: lot ? `Edit lot ${lot.lot_number}` : 'New Vaccine Lot',
      content: <VaccineLotForm lot={lot} vaccines={vaccines} />,
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  const handleDelete = (lot: IVaccineLot) => {
    openAlert({
      message: `Delete lot ${lot.lot_number}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete vaccine lot',
      onConfirm: () =>
        router.delete(route('vaccination.inventory.destroy', lot.id)),
    });
  };

  const columns: GridColDef<IVaccineLot>[] = [
    {
      field: 'vaccine',
      headerName: 'Vaccine',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => row.vaccine?.name,
    },
    {
      field: 'lot_number',
      headerName: 'Lot Number',
      flex: 1,
      minWidth: 180,
      renderCell: ({ row }) => (
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', height: '100%' }}
        >
          <span>{row.lot_number}</span>
          {!row.is_active && <Chip size="small" label="Inactive" />}
        </Stack>
      ),
    },
    {
      field: 'expiry_date',
      headerName: 'Expiry Date',
      flex: 1,
      minWidth: 130,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          color={getExpiryColor(row.expiry_date)}
          label={formatVaccinationDate(row.expiry_date)}
        />
      ),
    },
    {
      field: 'received_quantity',
      headerName: 'Received',
      flex: 1,
      minWidth: 100,
    },
    {
      field: 'used_quantity',
      headerName: 'Used',
      flex: 1,
      minWidth: 90,
    },
    {
      field: 'remaining_quantity',
      headerName: 'Remaining',
      flex: 1,
      minWidth: 110,
      renderCell: ({ row }) => (
        <Typography
          component="span"
          variant="body2"
          sx={{
            fontWeight: 600,
            color: row.remaining_quantity > 0 ? 'success.main' : 'error.main',
          }}
        >
          {row.remaining_quantity}
        </Typography>
      ),
    },
    {
      field: 'unit_cost',
      headerName: 'Unit Cost',
      flex: 1,
      minWidth: 100,
      valueGetter: (_value, row) =>
        row.unit_cost !== null ? formatPrice(row.unit_cost) : null,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('update_vaccine_lot') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit lot ${row.lot_number}`}
              onClick={() => openVaccineLotForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_vaccine_lot') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete lot ${row.lot_number}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Vaccine Inventory" />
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
          <Typography variant="h5">Vaccine Inventory</Typography>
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
              placeholder="Search lots or vaccines"
            />
            {can('create_vaccine_lot') && (
              <Button
                onClick={() => openVaccineLotForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Vaccine Lot
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={lots.data}
            columns={columns}
            rowCount={lots.total}
            paginationMode="server"
            paginationModel={{
              page: lots.current_page - 1,
              pageSize: lots.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[lots.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default VaccineInventory;
