import { router, usePage } from '@inertiajs/react';
import { Delete, Edit, Add } from '@mui/icons-material';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { Box, Typography, Button } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { type ISurveillance } from '@/interfaces';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';
import { O2_OPTIONS } from '@/utils/constants';

import SurveillanceForm from './partials/surveillance-form';

interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}
type Props = {
  patientId: number;
  visitId: number;
};
const SurveillanceTab = ({ patientId, visitId }: Props) => {
  const { openModal, closeModal, openAlert } = useModal();
  const { can } = usePermissions();
  const { surveillance } = usePage<{
    surveillance: PaginatedData<ISurveillance>;
  }>().props;
  const { data: rows, total, current_page, per_page } = surveillance;
  const handleCreate = () => {
    openModal({
      title: 'New Surveillance Record',
      content: (
        <SurveillanceForm
          patientId={patientId}
          defaultVisitId={visitId}
          onClose={closeModal}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const handleEdit = (s: ISurveillance) => {
    openModal({
      title: 'Edit Surveillance Record',
      content: (
        <SurveillanceForm
          patientId={patientId}
          surveillance={s}
          defaultVisitId={visitId}
          onClose={closeModal}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const handleDelete = (s: ISurveillance) => {
    openAlert({
      message: 'Delete this surveillance record?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(
          route('patients.surveillance.destroy', [patientId, s.id]),
        ),
    });
  };
  const handlePaginationModelChange = usePagination({
    route: route('patients.show', patientId),
    extraParams: { section: 'visit-history', tab: 'surveillance', visit: visitId },
    only: ['surveillance'],
  });
  const renderO2Supply = (value: string | null) => {
    const option = O2_OPTIONS.find((opt) => opt.value == value);

    return option?.label;
  };
  const columns: GridColDef<ISurveillance>[] = [
    {
      field: 'created_at',
      headerName: 'Date',
      flex: 1,
      minWidth: 150,
      valueGetter: (_value, row: ISurveillance) =>
        formatCreatedDateTime(row.created_at),
    },
    {
      field: 'blood_pressure',
      headerName: 'Blood Pressure',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row: ISurveillance) =>
        `${row.systolic}/${row.diastolic}`,
    },
    {
      field: 'pulse',
      headerName: 'Pulse',
      flex: 1,
      minWidth: 90,
    },
    {
      field: 'temperature',
      headerName: 'Temperature',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row: ISurveillance) => row.temperature.toFixed(1),
    },
    {
      field: 'rr',
      headerName: 'Respiratory Rate',
      flex: 1,
      minWidth: 90,
    },
    {
      field: 'spo2',
      headerName: 'SpO₂',
      flex: 1,
      minWidth: 90,
      renderCell: (params: GridRenderCellParams<ISurveillance>) =>
        params.row.spo2 ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'o2_supply',
      headerName: 'O₂ Supply',
      flex: 1,
      minWidth: 250,
      renderCell: (params: GridRenderCellParams<ISurveillance>) =>
        renderO2Supply(params.row.o2_supply) ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'note',
      headerName: 'Note',
      flex: 1,
      minWidth: 150,
      renderCell: (params: GridRenderCellParams<ISurveillance>) =>
        params.row.note ?? (
          <Typography component="span" color="text.disabled">
            &mdash;
          </Typography>
        ),
    },
    {
      field: 'created_by',
      headerName: 'Created By',
      flex: 1,
      minWidth: 130,
      renderCell: (params: GridRenderCellParams<ISurveillance>) =>
        params.value ?? <Box>&mdash;</Box>,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: (params) =>
        [
          can('update_surveillance') && (
            <GridActionsCellItem
              key={`edit-${params.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label="Edit surveillance"
              onClick={() => handleEdit(params.row)}
              showInMenu={false}
            />
          ),
          can('delete_surveillance') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label="Delete surveillance"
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
        }}
      >
        <Typography variant="h6">
          Vital sign records for this patient
        </Typography>
        {can('create_surveillance') && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={handleCreate}
          >
            New Record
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

export default SurveillanceTab;
