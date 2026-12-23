import { Head, router, usePage } from '@inertiajs/react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as Plus,
  Delete as Trash,
  Edit as Pencil,
} from '@mui/icons-material';
import DataTable, { Column } from '@/components/ui/table/data-table';
import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePermissions } from '@/hooks/use-permissions';
import { IVaccineLot } from '@/interfaces';
import VaccineLotForm from './partials/vaccine-lot-form';

type Props = {
  search: string;
  lots: IVaccineLot[];
  vaccines: { id: number; name: string }[];
};

const daysUntil = (date: string | null) => {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const InventoryIndex = () => {
  const { openModal, openAlert, closeModal } = useModal();
  const { can } = usePermissions();
  const { lots, vaccines, search } = usePage<Props>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/vaccination/inventory',
    searchProp: search,
  });

  const openCreate = () => {
    openModal({
      title: 'New Lot',
      content: <VaccineLotForm vaccines={vaccines} onClose={closeModal} />,
      config: { maxWidth: '3xl' },
    });
  };

  const openEdit = (lot: IVaccineLot) => {
    openModal({
      title: 'Edit Lot',
      content: (
        <VaccineLotForm lot={lot} vaccines={vaccines} onClose={closeModal} />
      ),
      config: { maxWidth: '3xl' },
    });
  };

  const openDelete = (lot: IVaccineLot) => {
    openAlert({
      message: 'Delete vaccine lot?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(`/vaccination/inventory/${lot.id}`),
    });
  };

  const columns: Column<IVaccineLot>[] = [
    {
      header: 'Vaccine',
      cell: (lot) => lot.vaccine?.name ?? '—',
    },
    {
      header: 'Lot number',
      cell: (lot) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2">{lot.lot_number}</Typography>
          {!lot.is_active && <Chip size="small" label={'Inactive'} />}
        </Stack>
      ),
    },
    {
      header: 'Expiry date',
      cell: (lot) => {
        const days = daysUntil(lot.expiry_date);
        const expired = days !== null && days < 0;
        const soon = days !== null && days >= 0 && days <= 30;

        return (
          <Chip
            size="small"
            color={expired ? 'error' : soon ? 'warning' : 'default'}
            label={lot.expiry_date ?? '—'}
          />
        );
      },
    },
    {
      header: 'Received',
      cell: (lot) => lot.received_quantity,
    },
    {
      header: 'Used',
      cell: (lot) => lot.used_quantity,
    },
    {
      header: 'Remaining',
      cell: (lot) => (
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            color: lot.remaining_quantity > 0 ? 'success.main' : 'error.main',
          }}
        >
          {lot.remaining_quantity}
        </Typography>
      ),
    },
    {
      header: 'Unit cost',
      cell: (lot) =>
        lot.unit_cost !== null ? `$${Number(lot.unit_cost).toFixed(2)}` : '—',
    },
    {
      header: 'Actions',
      cell: (lot) => (
        <Stack direction="row" spacing={0.5}>
          {can('update_vaccine_lot') && (
            <Tooltip title={'Edit'}>
              <IconButton size="small" onClick={() => openEdit(lot)}>
                <Pencil fontSize="small" color="info" />
              </IconButton>
            </Tooltip>
          )}
          {can('delete_vaccine_lot') && (
            <Tooltip title={'Delete'}>
              <IconButton size="small" onClick={() => openDelete(lot)}>
                <Trash fontSize="small" color="error" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Head title={'Vaccine Inventory'} />
      <Box sx={{ p: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}
        >
          <Typography variant="h6">{'Vaccine Inventory'}</Typography>
          <Stack direction="row" spacing={2}>
            <SearchBar
              sx={{ width: 320 }}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={'Search lot or vaccine'}
            />
            {can('create_vaccine_lot') && (
              <Button
                variant="contained"
                startIcon={<Plus fontSize="small" />}
                onClick={openCreate}
              >
                {'New Lot'}
              </Button>
            )}
          </Stack>
        </Stack>
        <DataTable
          data={lots}
          keyExtractor={(lot) => lot.id}
          columns={columns}
          emptyMessage={'No vaccine lots found.'}
        />
      </Box>
    </>
  );
};

export default InventoryIndex;
