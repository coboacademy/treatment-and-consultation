import { router, usePage, Link as InertiaLink } from '@inertiajs/react';
import { useModal } from '@/components/ui/modal';
import {
  Edit,
  Add,
  Visibility,
} from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import { IConsultation, IPagination } from '@/interfaces';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type React from 'react';
import { formatCreatedDateTime } from '@/utils/format';
import { Box, Button, Typography } from '@mui/material';
const ConsultationTab = ({
  patientId,
  visitId,
}: {
  patientId: number;
  visitId: number | null;
}) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const { consultations } = usePage<{
    consultations: IPagination<IConsultation>;
  }>().props;
  const { data: rows, total, current_page, per_page } = consultations;
  const handleDelete = (consultation: IConsultation) => {
    openAlert({
      message: 'Delete this consultation?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(
          `/patients/${patientId}/consultations/${consultation.id}`,
        ),
    });
  };
  const handlePaginationModelChange = usePagination({
    route: `/patients/${patientId}`,
    extraParams: { tab: 'consultation' },
    only: ['consultations'],
  });
  const columns: GridColDef[] = [
    {
      field: 'created_at',
      headerName: 'Created Date',
      flex: 1,
      minWidth: 150,
      valueGetter: (_value, row: IConsultation) =>
        formatCreatedDateTime(row.created_at),
    },
    {
      field: 'chief_complaint',
      headerName: 'Chief Complaint',
      flex: 2,
      minWidth: 220,
      renderCell: (params: GridRenderCellParams<IConsultation>) => (
        <Box
          component="span"
          sx={{
            display: 'block',
            maxWidth: 260,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {params.value}
        </Box>
      ),
    },
    {
      field: 'diagnosis',
      headerName: 'Diagnosis',
      flex: 1,
      minWidth: 150,
      renderCell: (params: GridRenderCellParams<IConsultation>) =>
        params.value ?? <Box sx={{}}>&mdash;</Box>,
    },
    {
      field: 'weight',
      headerName: 'Weight',
      flex: 1,
      minWidth: 120,
      renderCell: (params: GridRenderCellParams<IConsultation>) =>
        params.value ?? <Box sx={{}}>&mdash;</Box>,
    },
    {
      field: 'fee',
      headerName: 'Fee',
      flex: 1,
      minWidth: 110,
      valueGetter: (_: never, row: IConsultation) =>
        row.fee != null ? row.fee.toFixed(2) : null,
      renderCell: (params: GridRenderCellParams<IConsultation>) =>
        params.value ?? <Box sx={{}}>&mdash;</Box>,
    },
    {
      field: 'created_by',
      headerName: 'Created By',
      flex: 1,
      minWidth: 130,
      renderCell: (params: GridRenderCellParams<IConsultation>) =>
        params.value ?? <Box sx={{}}>&mdash;</Box>,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Action',
      width: 150,
      getActions: (params) => [
        <GridActionsCellItem
          key={`view-${params.id}`}
          icon={<Visibility sx={{ color: 'secondary.main' }} />}
          label="View consultation"
          onClick={() =>
            router.visit(
              `/patients/${patientId}/consultations/${params.row.id}`,
            )
          }
          showInMenu={false}
        />,
        can('update_consultation') && (
          <GridActionsCellItem
            key={`edit-${params.id}`}
            icon={<Edit sx={{ color: 'info.main' }} />}
            label="Edit consultation"
            onClick={() =>
              router.visit(
                `/patients/${patientId}/consultations/${params.row.id}/edit`,
              )
            }
            showInMenu={false}
          />
        ),
        can('delete_consultation') && (
          <GridActionsCellItem
            key={`delete-${params.id}`}
            icon={<DeleteIcon sx={{ color: 'error.main' }} />}
            label="Delete consultation"
            onClick={() => handleDelete(params.row as IConsultation)}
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
          Consultation List
        </Typography>
        {can('create_consultation') && (
          <Button
            component={InertiaLink as React.ElementType}
            href={`/patients/${patientId}/consultations/create${visitId ? `?visit=${visitId}` : ''}`}
            variant="contained"
            startIcon={<Add />}
          >
            New Consultation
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
        disableColumnMenu
        disableColumnSorting
        autoHeight
      />
    </>
  );
};
export default ConsultationTab;
