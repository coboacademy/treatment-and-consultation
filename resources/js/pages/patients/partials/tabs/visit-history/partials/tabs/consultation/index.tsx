import { Link, router, usePage } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  type GridColDef,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import type { ElementType } from 'react';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import type { IConsultation, IPagination } from '@/interfaces';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';

import { renderInvoiceLock } from '../../render-invoice-lock';
import { renderOptionalText } from '../../render-optional-text';

type Props = {
  patientId: number;
  visitId: number;
};

const ConsultationTab = ({ patientId, visitId }: Props) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const { consultations } = usePage<{
    consultations: IPagination<IConsultation>;
  }>().props;
  const { data: rows, total, current_page, per_page } = consultations;

  const handleDelete = (consultation: IConsultation) => {
    openAlert({
      message: 'Delete this consultation?',
      description: 'This action cannot be undone.',
      details: [
        {
          label: 'Date',
          value: formatCreatedDateTime(consultation.created_at),
        },
        { label: 'Diagnosis', value: consultation.diagnosis || '—' },
      ],
      variant: 'danger',
      confirmLabel: 'Delete consultation',
      onConfirm: () =>
        router.delete(
          route('patients.consultations.destroy', [patientId, consultation.id]),
          {
            preserveScroll: true,
            onError: ({ invoice }) => toast(invoice, { variant: 'error' }),
          },
        ),
    });
  };

  const handlePaginationModelChange = usePagination({
    route: route('patients.show', patientId),
    extraParams: { section: 'visit-history', tab: 'consultation', visit: visitId },
    only: ['consultations'],
  });

  const columns: GridColDef<IConsultation>[] = [
    {
      field: 'created_at',
      headerName: 'Created Date',
      flex: 1,
      minWidth: 150,
      valueGetter: (_value, row) =>
        formatCreatedDateTime(row.created_at),
    },
    {
      field: 'chief_complaint',
      headerName: 'Chief Complaint',
      flex: 2,
      minWidth: 220,
      renderCell: ({ value }) => (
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
          {value}
        </Box>
      ),
    },
    {
      field: 'diagnosis',
      headerName: 'Diagnosis',
      flex: 1,
      minWidth: 150,
      renderCell: ({ value }) => renderOptionalText(value),
    },
    {
      field: 'weight',
      headerName: 'Weight',
      flex: 1,
      minWidth: 120,
      renderCell: ({ value }) => renderOptionalText(value),
    },
    {
      field: 'fee',
      headerName: 'Fee',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row) =>
        row.fee === null ? null : formatPrice(row.fee),
      renderCell: ({ value }) => renderOptionalText(value),
    },
    {
      field: 'created_by',
      headerName: 'Created By',
      flex: 1,
      minWidth: 130,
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
            label={`View consultation from ${formatCreatedDateTime(row.created_at)}`}
            onClick={() =>
              router.visit(
                route('patients.consultations.show', [
                  patientId,
                  row.id,
                ]),
              )
            }
            showInMenu={false}
          />,
          can('update_consultation') && (
            <GridActionsCellItem
              key="edit"
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit consultation from ${formatCreatedDateTime(row.created_at)}`}
              onClick={() =>
                router.visit(
                  route('patients.consultations.edit', [
                    patientId,
                    row.id,
                  ]),
                )
              }
              showInMenu={false}
            />
          ),
          can('delete_consultation') &&
            (row.invoice_lock ? (
              renderInvoiceLock(row.invoice_lock, toast)
            ) : (
              <GridActionsCellItem
                key="delete"
                icon={<Delete sx={{ color: 'error.main' }} />}
                label={`Delete consultation from ${formatCreatedDateTime(row.created_at)}`}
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
        <Typography variant="h6">Consultation List</Typography>
        {can('create_consultation') && (
          <Button
            component={Link as ElementType}
            href={route('patients.consultations.create', {
              patient: patientId,
              visit: visitId,
            })}
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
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
        pageSizeOptions={[per_page]}
        disableRowSelectionOnClick
        disableColumnMenu
        disableColumnSorting
        autoHeight
      />
    </>
  );
};

export default ConsultationTab;
