import { router, usePage } from '@inertiajs/react';
import { Add, Delete, Edit } from '@mui/icons-material';
import {
  DataGrid,
  type GridColDef,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { Box, Button, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import type { IPagination, ISurveillance } from '@/interfaces';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';
import { O2_OPTIONS } from '@/utils/constants';

import { renderOptionalText } from '../../render-optional-text';
import SurveillanceForm from './partials/surveillance-form';

type Props = {
  patientId: number;
  visitId: number;
};

const getO2SupplyLabel = (value: string | null) =>
  O2_OPTIONS.find((option) => option.value === value)?.label;

const SurveillanceTab = ({ patientId, visitId }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const { surveillance } = usePage<{
    surveillance: IPagination<ISurveillance>;
  }>().props;
  const { data: rows, total, current_page, per_page } = surveillance;

  const openSurveillanceForm = (record?: ISurveillance) => {
    openModal({
      title: record ? 'Edit Surveillance Record' : 'New Surveillance Record',
      content: (
        <SurveillanceForm
          patientId={patientId}
          visitId={visitId}
          surveillance={record}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  const handleDelete = (record: ISurveillance) => {
    openAlert({
      message: 'Delete this surveillance record?',
      description: 'This action cannot be undone.',
      details: [
        { label: 'Date', value: formatCreatedDateTime(record.created_at) },
        {
          label: 'Blood pressure',
          value: `${record.systolic}/${record.diastolic}`,
        },
      ],
      variant: 'danger',
      confirmLabel: 'Delete record',
      onConfirm: () =>
        router.delete(
          route('patients.surveillance.destroy', [patientId, record.id]),
        ),
    });
  };

  const handlePaginationModelChange = usePagination({
    route: route('patients.show', patientId),
    extraParams: { section: 'visit-history', tab: 'surveillance', visit: visitId },
    only: ['surveillance'],
  });

  const columns: GridColDef<ISurveillance>[] = [
    {
      field: 'created_at',
      headerName: 'Date',
      flex: 1,
      minWidth: 150,
      valueGetter: (_value, row) =>
        formatCreatedDateTime(row.created_at),
    },
    {
      field: 'blood_pressure',
      headerName: 'Blood Pressure',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) =>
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
      valueGetter: (_value, row) => row.temperature.toFixed(1),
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
      renderCell: ({ row }) => renderOptionalText(row.spo2),
    },
    {
      field: 'o2_supply',
      headerName: 'O₂ Supply',
      flex: 1,
      minWidth: 250,
      renderCell: ({ row }) =>
        renderOptionalText(getO2SupplyLabel(row.o2_supply)),
    },
    {
      field: 'note',
      headerName: 'Note',
      flex: 1,
      minWidth: 150,
      renderCell: ({ row }) => renderOptionalText(row.note),
    },
    {
      field: 'created_by',
      headerName: 'Created By',
      flex: 1,
      minWidth: 130,
      renderCell: ({ row }) => renderOptionalText(row.created_by),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('update_surveillance') && (
            <GridActionsCellItem
              key="edit"
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit surveillance from ${formatCreatedDateTime(row.created_at)}`}
              onClick={() => openSurveillanceForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_surveillance') && (
            <GridActionsCellItem
              key="delete"
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete surveillance from ${formatCreatedDateTime(row.created_at)}`}
              onClick={() => handleDelete(row)}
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
            onClick={() => openSurveillanceForm()}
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
