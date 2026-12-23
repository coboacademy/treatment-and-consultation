import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { useModal } from '@/components/ui/modal';
import {
  Add as Plus,
  Visibility as Eye,
  Edit as Pencil,
} from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import { IParaClinicRequest } from '@/interfaces';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import ParaClinicForm from '@/pages/patients/partials/tabs/visit-history/partials/tabs/para-clinic/partials/create-or-edit';
import ParaClinicView from '@/pages/patients/partials/tabs/visit-history/partials/tabs/para-clinic/partials/view';
import {
  STATUS_COLORS,
  STATUS_OPTIONS,
  getStatusTransitions,
} from '@/pages/patients/partials/tabs/visit-history/partials/tabs/para-clinic/partials/status';
import { useToast } from '@/components/ui/toast';
const StatusCell = ({
  request,
  isUpdating,
  canUpdate,
  onChange,
}: {
  request: IParaClinicRequest;
  isUpdating: boolean;
  canUpdate: boolean;
  onChange: (request: IParaClinicRequest, status: string) => void;
}) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const transitions = canUpdate ? getStatusTransitions(request.status) : [];
  const label = STATUS_OPTIONS[request.status]
    ? STATUS_OPTIONS[request.status]
    : request.status;
  return (
    <>
      <Tooltip title={transitions.length > 0 ? 'Change status' : ''}>
        <span>
          <Chip
            size="small"
            label={label}
            color={STATUS_COLORS[request.status] ?? 'default'}
            onClick={
              transitions.length > 0
                ? (event) => setAnchorEl(event.currentTarget)
                : undefined
            }
            disabled={isUpdating}
            sx={{ cursor: transitions.length > 0 ? 'pointer' : 'default' }}
          />
        </span>
      </Tooltip>
      {isUpdating && <CircularProgress size={14} sx={{ ml: 1 }} />}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        {transitions.map((status) => (
          <MenuItem
            key={status}
            onClick={() => {
              setAnchorEl(null);
              onChange(request, status);
            }}
            sx={{
              color: status === 'cancelled' ? 'error.main' : 'text.primary',
            }}
          >
            {STATUS_OPTIONS[status] ?? status}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}
const ParaClinicByPatientTab = ({
  patientId,
  selectedVisitId,
}: {
  patientId: number;
  selectedVisitId: number | null;
}) => {
  const { openAlert, openModal } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const { paraClinicRequests, consultationDiagnoses } = usePage<{
    paraClinicRequests: PaginatedData<IParaClinicRequest>;
    consultationDiagnoses: string[];
  }>().props;
  const { data: rows, total, current_page, per_page } = paraClinicRequests;
  const applyStatus = (request: IParaClinicRequest, status: string) => {
    setUpdatingId(request.id);
    router.patch(
      `/para-clinic-requests/${request.id}/status`,
      { status },
      {
        preserveScroll: true,
        preserveState: true,
        only: ['paraClinicRequests'],
        onError: () => {
          toast('Failed to update status.', { variant: 'error' });
        },
        onFinish: () => setUpdatingId(null),
      },
    );
  };
  const handleStatusChange = (request: IParaClinicRequest, status: string) => {
    const statusLabel = STATUS_OPTIONS[status]
      ? STATUS_OPTIONS[status]
      : status;
    if (status === 'cancelled' || status === 'completed') {
      openAlert({
        message: `Change status to ${statusLabel}?`,
        description: 'This updates the request workflow status.',
        variant: status === 'cancelled' ? 'danger' : 'warning',
        confirmLabel: 'Confirm',
        onConfirm: () => applyStatus(request, status),
      });
      return;
    }
    applyStatus(request, status);
  };
  const handleDelete = (request: IParaClinicRequest) => {
    openAlert({
      message: 'Delete this para clinic request?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(`/para-clinic-requests/${request.id}`),
    });
  };
  const handleView = (request: IParaClinicRequest) => {
    openModal({
      title: request.request_number,
      content: (
        <ParaClinicView
          requestId={request.id}
          canUpdate={can('update_para_clinic_request')}
        />
      ),
    });
  };
  const handleEdit = (request: IParaClinicRequest) => {
    openModal({
      title: `Edit ${request.request_number}`,
      content: (
        <ParaClinicForm
          requestId={request.id}
          patientId={patientId}
          visitId={selectedVisitId}
          consultationDiagnoses={consultationDiagnoses}
        />
      ),
      config: { preventClickAway: true, scroll: 'body' },
    });
  };
  const openRequestForm = () => {
    openModal({
      title: 'New Para Clinic Request',
      content: (
        <ParaClinicForm
          patientId={patientId}
          visitId={selectedVisitId}
          consultationDiagnoses={consultationDiagnoses}
        />
      ),
      config: { preventClickAway: true, scroll: 'body' },
    });
  };
  const handlePaginationModelChange = usePagination({
    route: `/patients/${patientId}`,
    extraParams: { tab: 'para-clinic' },
    only: ['paraClinicRequests'],
  });
  const columns: GridColDef[] = [
    {
      field: 'request_number',
      headerName: 'Request No.',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'request_date',
      headerName: 'Date',
      flex: 1,
      minWidth: 160,
    },
    {
      field: 'clinical_reason',
      headerName: 'Clinical Reason',
      flex: 1,
      minWidth: 160,
    },
    {
      field: 'notes',
      headerName: 'Note',
      flex: 1,
      minWidth: 160,
    },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 140,
      renderCell: (params: GridRenderCellParams<IParaClinicRequest>) => (
        <StatusCell
          request={params.row}
          isUpdating={updatingId === params.row.id}
          canUpdate={can('update_para_clinic_request')}
          onChange={handleStatusChange}
        />
      ),
    },
    {
      field: 'fee',
      headerName: 'Fee',
      flex: 1,
      minWidth: 130,
      valueGetter: (_: never, row: IParaClinicRequest) =>
        row.fee != null ? `$${row.fee.toFixed(2)}` : null,
      renderCell: (params: GridRenderCellParams<IParaClinicRequest>) =>
        params.value ?? (
          <Box sx={{}}>
            <Typography component="span" color="text.disabled">
              &mdash;
            </Typography>
          </Box>
        ),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Action',
      width: 130,
      getActions: (params) =>
        [
          <GridActionsCellItem
            key={`view-${params.id}`}
            icon={<Eye sx={{ color: 'secondary.main' }} />}
            label="View request"
            onClick={() => handleView(params.row as IParaClinicRequest)}
            showInMenu={false}
          />,
          can('update_para_clinic_request') && (
            <GridActionsCellItem
              key={`edit-${params.id}`}
              icon={<Pencil sx={{ color: 'info.main' }} />}
              label="Edit request"
              onClick={() => handleEdit(params.row as IParaClinicRequest)}
              showInMenu={false}
            />
          ),
          can('delete_para_clinic_request') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<DeleteIcon sx={{ color: 'error.main' }} />}
              label="Delete request"
              onClick={() => handleDelete(params.row as IParaClinicRequest)}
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
          Para clinic test requests for this patient
        </Typography>
        {can('create_para_clinic_request') && (
          <Button
            onClick={openRequestForm}
            variant="contained"
            startIcon={<Plus sx={{ fontSize: 16 }} />}
          >
            New Request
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
export default ParaClinicByPatientTab;
