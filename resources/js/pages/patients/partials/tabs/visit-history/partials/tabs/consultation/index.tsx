import { router, usePage, Link as InertiaLink } from '@inertiajs/react';
import { Delete, Edit, Add, Visibility } from '@mui/icons-material';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import type React from 'react';
import { Box, Button, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { type IConsultation, type IPagination } from '@/interfaces';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';

type Props = {
  patientId: number;
  visitId: number;
};

const renderOptionalText = ({ value }: GridRenderCellParams<IConsultation>) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );

const ConsultationTab = ({ patientId, visitId }: Props) => {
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
          route('patients.consultations.destroy', [patientId, consultation.id]),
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
      renderCell: renderOptionalText,
    },
    {
      field: 'weight',
      headerName: 'Weight',
      flex: 1,
      minWidth: 120,
      renderCell: renderOptionalText,
    },
    {
      field: 'fee',
      headerName: 'Fee',
      flex: 1,
      minWidth: 110,
      valueGetter: (_: never, row: IConsultation) =>
        row.fee != null ? row.fee.toFixed(2) : null,
      renderCell: renderOptionalText,
    },
    {
      field: 'created_by',
      headerName: 'Created By',
      flex: 1,
      minWidth: 130,
      renderCell: renderOptionalText,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: (params) =>
        [
          <GridActionsCellItem
            key={`view-${params.id}`}
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label="View consultation"
            onClick={() =>
              router.visit(
                route('patients.consultations.show', [
                  patientId,
                  params.row.id,
                ]),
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
                  route('patients.consultations.edit', [
                    patientId,
                    params.row.id,
                  ]),
                )
              }
              showInMenu={false}
            />
          ),
          can('delete_consultation') && (
            <GridActionsCellItem
              key={`delete-${params.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label="Delete consultation"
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
        <Typography variant="h6">Consultation List</Typography>
        {can('create_consultation') && (
          <Button
            component={InertiaLink as React.ElementType}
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
