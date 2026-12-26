import { router, usePage } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';
import { useState } from 'react';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPagination, IParaClinicRequest } from '@/interfaces';
import { formatPrice } from '@/utils/format';

import { renderInvoiceLock } from '../../render-invoice-lock';
import { renderOptionalText } from '../../render-optional-text';
import ParaClinicForm from './partials/create-or-edit';
import { formatRequestDate } from './partials/request-date';
import { getRequestDetails, getStatusConfirmation } from './partials/status';
import StatusCell from './partials/status-cell';
import ParaClinicView from './partials/view';

type Props = {
  patientId: number;
  selectedVisitId: number;
};

const ParaClinicTab = ({ patientId, selectedVisitId }: Props) => {
  const { openAlert, openModal } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const { paraClinicRequests, consultationDiagnoses } = usePage<{
    paraClinicRequests: IPagination<IParaClinicRequest>;
    consultationDiagnoses: string[];
  }>().props;
  const { data: rows, total, current_page, per_page } = paraClinicRequests;

  const applyStatus = (request: IParaClinicRequest, status: string) => {
    router.patch(
      route('para-clinic-requests.update-status', request.id),
      { status },
      {
        preserveScroll: true,
        preserveState: true,
        only: ['paraClinicRequests'],
        onStart: () => setUpdatingId(request.id),
        onError: () => {
          toast('Failed to update status.', { variant: 'error' });
        },
        onFinish: () => setUpdatingId(null),
      },
    );
  };

  const handleStatusChange = (request: IParaClinicRequest, status: string) => {
    const confirmation = getStatusConfirmation(request, status);

    if (confirmation) {
      openAlert({
        ...confirmation,
        onConfirm: () => applyStatus(request, status),
      });

      return;
    }

    applyStatus(request, status);
  };

  const handleDelete = (request: IParaClinicRequest) => {
    openAlert({
      message: `Delete request ${request.request_number}?`,
      description: 'This action cannot be undone.',
      details: getRequestDetails(request),
      variant: 'danger',
      confirmLabel: 'Delete request',
      onConfirm: () =>
        router.delete(route('para-clinic-requests.destroy', request.id), {
          preserveScroll: true,
          onError: ({ invoice }) => toast(invoice, { variant: 'error' }),
        }),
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

  const openRequestForm = (request?: IParaClinicRequest) => {
    openModal({
      title: request
        ? `Edit ${request.request_number}`
        : 'New Para Clinic Request',
      content: (
        <ParaClinicForm
          requestId={request?.id}
          patientId={patientId}
          visitId={selectedVisitId}
          consultationDiagnoses={consultationDiagnoses}
        />
      ),
      config: { preventClickAway: true, scroll: 'body' },
    });
  };

  const handlePaginationModelChange = usePagination({
    route: route('patients.show', patientId),
    extraParams: { section: 'visit-history', tab: 'para-clinic', visit: selectedVisitId },
    only: ['paraClinicRequests'],
  });

  const columns: GridColDef<IParaClinicRequest>[] = [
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
      valueFormatter: (value: string | null) => formatRequestDate(value),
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
      renderCell: ({ row }) => (
        <StatusCell
          request={row}
          isUpdating={updatingId === row.id}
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
      valueGetter: (_value, row) =>
        row.fee === null ? null : formatPrice(row.fee),
      renderCell: ({ value }) => renderOptionalText(value),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          <GridActionsCellItem
            key="view"
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label={`View ${row.request_number}`}
            onClick={() => handleView(row)}
            showInMenu={false}
          />,
          can('update_para_clinic_request') && (
            <GridActionsCellItem
              key="edit"
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.request_number}`}
              onClick={() => openRequestForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_para_clinic_request') &&
            (row.invoice_lock ? (
              renderInvoiceLock(row.invoice_lock, toast)
            ) : (
              <GridActionsCellItem
                key="delete"
                icon={<Delete sx={{ color: 'error.main' }} />}
                label={`Delete ${row.request_number}`}
                onClick={() => handleDelete(row)}
                showInMenu={false}
              />
            )),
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
          Para clinic test requests for this patient
        </Typography>
        {can('create_para_clinic_request') && (
          <Button
            onClick={() => openRequestForm()}
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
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
        pageSizeOptions={[per_page]}
        disableRowSelectionOnClick
        autoHeight
      />
    </>
  );
};

export default ParaClinicTab;
