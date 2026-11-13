import { router, usePage } from '@inertiajs/react';
import { Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useModal } from '@/components/modal';
import { usePagination } from '@/hooks/usePagination';
import { formatCreatedDateTime, formatDate } from '@/utils/date';
import { IMedicineDispensing } from '@/interfaces/IMedicineDispensing';
import MedicineDispensingForm from './partials/MedicineDispensingForm';

interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

type Medicine = {
  id: number;
  name: string;
  unit_id?: number | null;
  unit?: { id: number; name: string } | null;
};

type Props = {
  patientId: number;
  visitId: number | null;
};

const DispensingTab = ({ patientId, visitId }: Props) => {
  const { openModal, closeModal, openAlert } = useModal();
  const { dispensings, medicines } = usePage<{
    dispensings: PaginatedData<IMedicineDispensing>;
    medicines: Medicine[];
  }>().props;
  const { t } = useTranslation();
  const { data: rows, total, current_page, per_page } = dispensings;

  const handleCreate = () => {
    openModal({
      title: t('patients.dispensing.createTitle'),
      content: (
        <MedicineDispensingForm
          patientId={patientId}
          defaultVisitId={visitId}
          medicines={medicines}
          onClose={closeModal}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'xl' },
    });
  };

  const handleDelete = (dispensing: IMedicineDispensing) => {
    openAlert({
      message: t('patients.dispensing.deleteMessage'),
      description: t('common.deleteDescription'),
      variant: 'danger',
      confirmLabel: t('common.delete'),
      onConfirm: () =>
        router.delete(`/patients/${patientId}/dispensings/${dispensing.id}`),
    });
  };

  const handlePaginationModelChange = usePagination({
    route: `/patients/${patientId}`,
    extraParams: { tab: 'dispensing' },
    only: ['dispensings'],
  });

  const columns: GridColDef[] = [
    {
      field: 'dispensed_at',
      headerName: t('patients.dispensing.colDate'),
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row: IMedicineDispensing) =>
        formatCreatedDateTime(row.dispensed_at),
    },
    {
      field: 'medicine',
      headerName: t('patients.dispensing.colMedicine'),
      flex: 1.5,
      minWidth: 180,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.medicine?.name ?? '—',
    },
    {
      field: 'quantity',
      headerName: t('patients.dispensing.colQuantity'),
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.unit ? `${row.quantity} ${row.unit}` : row.quantity,
    },
    {
      field: 'visit',
      headerName: t('patients.dispensing.colVisit'),
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.visit
          ? `${row.visit.type} · ${formatDate(row.visit.created_at)}`
          : '—',
    },
    {
      field: 'dispensed_by',
      headerName: t('patients.dispensing.colDispensedBy'),
      flex: 1,
      minWidth: 140,
      renderCell: (params: GridRenderCellParams<IMedicineDispensing>) =>
        params.value ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'notes',
      headerName: t('patients.dispensing.colNote'),
      flex: 1.5,
      minWidth: 180,
      renderCell: (params: GridRenderCellParams<IMedicineDispensing>) =>
        params.row.notes ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: t('patients.dispensing.colActions'),
      width: 90,
      getActions: (params) => [
        <GridActionsCellItem
          key={`delete-${params.id}`}
          icon={<DeleteIcon sx={{ fontSize: 16, color: '#dc2626' }} />}
          label={t('patients.dispensing.deleteAction')}
          onClick={() => handleDelete(params.row as IMedicineDispensing)}
          showInMenu={false}
        />,
      ],
    },
  ];

  return (
    <Box>
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('patients.dispensing.subtitle')}
        </Typography>
        <Button
          variant="contained"
          startIcon={<Plus sx={{ fontSize: 16 }} />}
          onClick={handleCreate}
        >
          {t('patients.dispensing.newDispensing')}
        </Button>
      </Box>

      <DataGrid
        rows={rows}
        columns={columns}
        rowCount={total}
        paginationMode="server"
        paginationModel={{ page: current_page - 1, pageSize: per_page }}
        onPaginationModelChange={handlePaginationModelChange}
        pageSizeOptions={[10]}
        disableRowSelectionOnClick
        autoHeight
      />
    </Box>
  );
};

export default DispensingTab;
