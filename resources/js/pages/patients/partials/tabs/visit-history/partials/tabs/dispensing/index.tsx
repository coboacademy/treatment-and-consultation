import { router, usePage } from '@inertiajs/react';
import { Delete, Add } from '@mui/icons-material';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { Box, Button, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime, formatDate } from '@/utils/format';
import { type IMedicineDispensing } from '@/interfaces';

import MedicineDispensingForm from './partials/medicine-dispensing-form';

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
  visitId: number;
};

const DispensingTab = ({ patientId, visitId }: Props) => {
  const { openModal, closeModal, openAlert } = useModal();
  const { can } = usePermissions();
  const { dispensings, medicines } = usePage<{
    dispensings: PaginatedData<IMedicineDispensing>;
    medicines: Medicine[];
  }>().props;
  const { data: rows, total, current_page, per_page } = dispensings;

  const handleCreate = () => {
    openModal({
      title: 'Dispense Medicine',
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
      message: 'Delete this dispensing record?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(
          route('patients.dispensings.destroy', [patientId, dispensing.id]),
        ),
    });
  };

  const handlePaginationModelChange = usePagination({
    route: route('patients.show', patientId),
    extraParams: { section: 'visit-history', tab: 'dispensing', visit: visitId },
    only: ['dispensings'],
  });

  const columns: GridColDef<IMedicineDispensing>[] = [
    {
      field: 'dispensed_at',
      headerName: 'Date',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row: IMedicineDispensing) =>
        formatCreatedDateTime(row.dispensed_at),
    },
    {
      field: 'medicine',
      headerName: 'Medicine',
      flex: 1.5,
      minWidth: 180,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.medicine?.name ?? '—',
    },
    {
      field: 'quantity',
      headerName: 'Quantity',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.unit ? `${row.quantity} ${row.unit}` : row.quantity,
    },
    {
      field: 'visit',
      headerName: 'Visit',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row: IMedicineDispensing) =>
        row.visit
          ? `${row.visit.type} · ${formatDate(row.visit.created_at)}`
          : '—',
    },
    {
      field: 'dispensed_by',
      headerName: 'Dispensed By',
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
      headerName: 'Note',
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
      headerName: 'Actions',
      width: 90,
      getActions: (params) =>
        [
          can('delete_dispensing') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label="Delete dispensing"
              onClick={() => handleDelete(params.row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography variant="h6">
          Medicines dispensed to this patient
        </Typography>
        {can('create_dispensing') && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={handleCreate}
          >
            Dispense Medicine
          </Button>
        )}
      </Box>

      <DataGrid
        rows={rows}
        columns={columns}
        rowCount={total}
        paginationMode="server"
        paginationModel={{ page: current_page - 1, pageSize: per_page }}
        onPaginationModelChange={handlePaginationModelChange}
        pageSizeOptions={[per_page]}
        disableRowSelectionOnClick
        autoHeight
      />
    </>
  );
};

export default DispensingTab;
