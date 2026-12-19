import { Head, router, usePage } from '@inertiajs/react';
import { Box, Button, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { Add as Plus, Delete as Trash, Edit as Pencil } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import DataTable, { Column } from '@/components/table/DataTable';
import { useModal } from '@/components/modal';
import { IVaccinePackage } from '@/interfaces/IVaccination';
import VaccinePackageForm from './partials/VaccinePackageForm';

type Props = {
  packages: IVaccinePackage[];
  vaccines: { id: number; name: string }[];
};

const VaccinePackagesIndex = () => {
  const { t } = useTranslation();
  const { openModal, openAlert, closeModal } = useModal();
  const { packages, vaccines } = usePage<Props>().props;

  const openCreate = () => {
    openModal({
      title: t('patients.vaccination.newPackage'),
      content: <VaccinePackageForm vaccines={vaccines} onClose={closeModal} />,
      config: { maxWidth: '3xl' },
    });
  };

  const openEdit = (vaccinePackage: IVaccinePackage) => {
    openModal({
      title: t('patients.vaccination.editPackage'),
      content: (
        <VaccinePackageForm
          package={vaccinePackage}
          vaccines={vaccines}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
    });
  };

  const openDelete = (vaccinePackage: IVaccinePackage) => {
    openAlert({
      message: t('patients.vaccination.deletePackageTitle'),
      description: t('common.deleteDescription'),
      variant: 'danger',
      confirmLabel: t('common.delete'),
      onConfirm: () => router.delete(`/settings/vaccine-packages/${vaccinePackage.id}`),
    });
  };

  const columns: Column<IVaccinePackage>[] = [
    {
      header: t('patients.vaccination.packageName'),
      cell: (row) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {row.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.description ?? '—'}
          </Typography>
        </Box>
      ),
    },
    {
      header: t('patients.vaccination.price'),
      cell: (row) => `$${Number(row.price).toFixed(2)}`,
    },
    {
      header: t('patients.vaccination.validityDays'),
      cell: (row) => row.validity_days ?? '—',
    },
    {
      header: t('patients.vaccination.packageItems'),
      cell: (row) => (
        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
          {row.items.map((item, index) => (
            <Chip
              key={`${row.id}-${index}`}
              size="small"
              label={`${item.vaccine?.name ?? item.vaccine_id} × ${item.doses}`}
            />
          ))}
        </Stack>
      ),
    },
    {
      header: t('patients.vaccination.statusLabel'),
      cell: (row) => (
        <Chip
          size="small"
          color={row.is_active ? 'success' : 'default'}
          label={row.is_active ? t('patients.vaccination.active') : t('patients.vaccination.inactive')}
        />
      ),
    },
    {
      header: t('patients.vaccination.actions'),
      cell: (row) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title={t('common.edit')}>
            <IconButton size="small" onClick={() => openEdit(row)}>
              <Pencil fontSize="small" color="info" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('common.delete')}>
            <IconButton size="small" onClick={() => openDelete(row)}>
              <Trash fontSize="small" color="error" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Head title={t('patients.vaccination.packagesTitle')} />
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6">{t('patients.vaccination.packagesTitle')}</Typography>
          <Button variant="contained" startIcon={<Plus fontSize="small" />} onClick={openCreate}>
            {t('patients.vaccination.newPackage')}
          </Button>
        </Stack>
        <DataTable
          data={packages}
          keyExtractor={(row) => row.id}
          columns={columns}
          emptyMessage={t('patients.vaccination.noPackages')}
        />
      </Box>
    </>
  );
};

export default VaccinePackagesIndex;
