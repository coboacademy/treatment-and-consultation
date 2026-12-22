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
import DataTable, { Column } from '@/components/table/DataTable';
import { useModal } from '@/components/modal';
import { IVaccinePackage } from '@/interfaces/IVaccination';
import VaccinePackageForm from './partials/VaccinePackageForm';

type Props = {
  packages: IVaccinePackage[];
  vaccines: { id: number; name: string }[];
};

const VaccinePackagesIndex = () => {
  const { openModal, openAlert, closeModal } = useModal();
  const { packages, vaccines } = usePage<Props>().props;

  const openCreate = () => {
    openModal({
      title: 'New Package',
      content: <VaccinePackageForm vaccines={vaccines} onClose={closeModal} />,
      config: { maxWidth: '3xl' },
    });
  };

  const openEdit = (vaccinePackage: IVaccinePackage) => {
    openModal({
      title: 'Edit Package',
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
      message: 'Delete vaccine package?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(`/settings/vaccine-packages/${vaccinePackage.id}`),
    });
  };

  const columns: Column<IVaccinePackage>[] = [
    {
      header: 'Package name',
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
      header: 'Price',
      cell: (row) => `$${Number(row.price).toFixed(2)}`,
    },
    {
      header: 'Validity (days)',
      cell: (row) => row.validity_days ?? '—',
    },
    {
      header: 'Package items',
      cell: (row) => (
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ flexWrap: 'wrap', gap: 0.5 }}
        >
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
      header: 'Status',
      cell: (row) => (
        <Chip
          size="small"
          color={row.is_active ? 'success' : 'default'}
          label={row.is_active ? 'Active' : 'Inactive'}
        />
      ),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title={'Edit'}>
            <IconButton size="small" onClick={() => openEdit(row)}>
              <Pencil fontSize="small" color="info" />
            </IconButton>
          </Tooltip>
          <Tooltip title={'Delete'}>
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
      <Head title={'Vaccine Packages'} />
      <Box sx={{ p: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}
        >
          <Typography variant="h6">{'Vaccine Packages'}</Typography>
          <Button
            variant="contained"
            startIcon={<Plus fontSize="small" />}
            onClick={openCreate}
          >
            {'New Package'}
          </Button>
        </Stack>
        <DataTable
          data={packages}
          keyExtractor={(row) => row.id}
          columns={columns}
          emptyMessage={'No vaccine packages defined.'}
        />
      </Box>
    </>
  );
};

export default VaccinePackagesIndex;
