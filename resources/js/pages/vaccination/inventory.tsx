import { Head, router, usePage } from '@inertiajs/react';
import { Box, Button, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { Add as Plus, Delete as Trash, Edit as Pencil } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import DataTable, { Column } from '@/components/table/DataTable';
import SearchBar from '@/components/searchBar';
import { useModal } from '@/components/modal';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { IVaccineLot } from '@/interfaces/IVaccination';
import VaccineLotForm from './partials/VaccineLotForm';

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
  const { t } = useTranslation();
  const { openModal, openAlert, closeModal } = useModal();
  const { lots, vaccines, search } = usePage<Props>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/vaccination/inventory',
    searchProp: search,
  });

  const openCreate = () => {
    openModal({
      title: t('patients.vaccination.newLot'),
      content: <VaccineLotForm vaccines={vaccines} onClose={closeModal} />,
      config: { maxWidth: '3xl' },
    });
  };

  const openEdit = (lot: IVaccineLot) => {
    openModal({
      title: t('patients.vaccination.editLot'),
      content: <VaccineLotForm lot={lot} vaccines={vaccines} onClose={closeModal} />,
      config: { maxWidth: '3xl' },
    });
  };

  const openDelete = (lot: IVaccineLot) => {
    openAlert({
      message: t('patients.vaccination.deleteLotTitle'),
      description: t('common.deleteDescription'),
      variant: 'danger',
      confirmLabel: t('common.delete'),
      onConfirm: () => router.delete(`/vaccination/inventory/${lot.id}`),
    });
  };

  const columns: Column<IVaccineLot>[] = [
    {
      header: t('patients.vaccination.vaccine'),
      cell: (lot) => lot.vaccine?.name ?? '—',
    },
    {
      header: t('patients.vaccination.lotNumber'),
      cell: (lot) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2">{lot.lot_number}</Typography>
          {!lot.is_active && <Chip size="small" label={t('patients.vaccination.inactive')} />}
        </Stack>
      ),
    },
    {
      header: t('patients.vaccination.expiryDate'),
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
      header: t('patients.vaccination.receivedQuantity'),
      cell: (lot) => lot.received_quantity,
    },
    {
      header: t('patients.vaccination.usedQuantity'),
      cell: (lot) => lot.used_quantity,
    },
    {
      header: t('patients.vaccination.remainingQuantity'),
      cell: (lot) => (
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, color: lot.remaining_quantity > 0 ? 'success.main' : 'error.main' }}
        >
          {lot.remaining_quantity}
        </Typography>
      ),
    },
    {
      header: t('patients.vaccination.unitCost'),
      cell: (lot) => (lot.unit_cost !== null ? `$${Number(lot.unit_cost).toFixed(2)}` : '—'),
    },
    {
      header: t('patients.vaccination.actions'),
      cell: (lot) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title={t('common.edit')}>
            <IconButton size="small" onClick={() => openEdit(lot)}>
              <Pencil fontSize="small" color="info" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('common.delete')}>
            <IconButton size="small" onClick={() => openDelete(lot)}>
              <Trash fontSize="small" color="error" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Head title={t('patients.vaccination.inventoryTitle')} />
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6">{t('patients.vaccination.inventoryTitle')}</Typography>
          <Stack direction="row" spacing={2}>
            <SearchBar
              sx={{ width: 320 }}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t('patients.vaccination.searchLots')}
            />
            <Button variant="contained" startIcon={<Plus fontSize="small" />} onClick={openCreate}>
              {t('patients.vaccination.newLot')}
            </Button>
          </Stack>
        </Stack>
        <DataTable
          data={lots}
          keyExtractor={(lot) => lot.id}
          columns={columns}
          emptyMessage={t('patients.vaccination.noLots')}
        />
      </Box>
    </>
  );
};

export default InventoryIndex;
