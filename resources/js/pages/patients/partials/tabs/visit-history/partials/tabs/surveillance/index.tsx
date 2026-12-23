import { usePage } from '@inertiajs/react';
import { router } from '@inertiajs/react';
import { useModal } from '@/components/ui/modal';
import { Edit as Pencil, Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import { ISurveillance } from '@/interfaces';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';
import { Box, Typography, Button } from '@mui/material';
import SurveillanceForm from './partials/surveillance-form';
import { O2_OPTIONS } from '@/utils/constants';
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
  visitId: number | null;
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
        router.delete(`/patients/${patientId}/surveillance/${s.id}`),
    });
  };
  const handlePaginationModelChange = usePagination({
    route: `/patients/${patientId}`,
    extraParams: { tab: 'surveillance' },
    only: ['surveillance'],
  });
  const renderO2Supply = (value: string | null) => {
    const option = O2_OPTIONS.find((opt) => opt.value == value);
    return option?.label;
  };
  const columns: GridColDef[] = [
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
              icon={<Pencil sx={{ color: 'info.main' }} />}
              label="Edit surveillance"
              onClick={() => handleEdit(params.row as ISurveillance)}
              showInMenu={false}
            />
          ),
          can('delete_surveillance') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<DeleteIcon sx={{ color: 'error.main' }} />}
              label="Delete surveillance"
              onClick={() => handleDelete(params.row as ISurveillance)}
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
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="subtitle2" color="textSecondary">
          Vital sign records for this patient
        </Typography>
        {can('create_surveillance') && (
          <Button
            variant="contained"
            startIcon={<Plus sx={{ fontSize: 16 }} />}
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
        pageSizeOptions={[10]}
        disableRowSelectionOnClick
        autoHeight
      />
    </>
  );
};
export default SurveillanceTab;
