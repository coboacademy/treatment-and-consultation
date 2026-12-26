import { router, usePage } from '@inertiajs/react';
import { Add, Delete } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IMedicineDispensing,
  IMedicineOption,
  IPagination,
  IPrescription,
} from '@/interfaces';
import { formatCreatedDateTime, formatDate } from '@/utils/format';

import { renderInvoiceLock } from '../../render-invoice-lock';
import MedicineDispensingForm from './partials/medicine-dispensing-form';

type Props = {
  patientId: number;
  visitId: number;
  prescription: IPrescription | null;
};

const getQuantityLabel = ({ quantity, unit }: IMedicineDispensing) =>
  unit ? `${quantity} ${unit}` : String(quantity);

const renderOptionalText = (value: string | null) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );

const DispensingTab = ({ patientId, visitId, prescription }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const { dispensings, medicines } = usePage<{
    dispensings: IPagination<IMedicineDispensing>;
    medicines: IMedicineOption[];
  }>().props;
  const { data: rows, total, current_page, per_page } = dispensings;

  const openDispensingForm = () => {
    openModal({
      title: 'Dispense Medicine',
      content: (
        <MedicineDispensingForm
          patientId={patientId}
          visitId={visitId}
          medicines={medicines}
          prescription={prescription}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'xl' },
    });
  };

  const handleDelete = (dispensing: IMedicineDispensing) => {
    openAlert({
      message: 'Delete this dispensing record?',
      description: 'This action cannot be undone.',
      details: [
        { label: 'Medicine', value: dispensing.medicine?.name ?? '—' },
        { label: 'Quantity', value: getQuantityLabel(dispensing) },
        {
          label: 'Date',
          value: formatCreatedDateTime(dispensing.dispensed_at),
        },
      ],
      variant: 'danger',
      confirmLabel: 'Delete record',
      onConfirm: () =>
        router.delete(
          route('patients.dispensings.destroy', [patientId, dispensing.id]),
          {
            preserveScroll: true,
            onError: ({ invoice }) => toast(invoice, { variant: 'error' }),
          },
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
      valueGetter: (_value, row) =>
        formatCreatedDateTime(row.dispensed_at),
    },
    {
      field: 'medicine',
      headerName: 'Medicine',
      flex: 1.5,
      minWidth: 180,
      valueGetter: (_value, row) =>
        row.medicine?.name ?? '—',
    },
    {
      field: 'quantity',
      headerName: 'Quantity',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row) =>
        getQuantityLabel(row),
    },
    {
      field: 'visit',
      headerName: 'Visit',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) =>
        row.visit
          ? `${row.visit.type} · ${formatDate(row.visit.created_at)}`
          : '—',
    },
    {
      field: 'dispensed_by',
      headerName: 'Dispensed By',
      flex: 1,
      minWidth: 140,
      renderCell: ({ row }) => renderOptionalText(row.dispensed_by),
    },
    {
      field: 'notes',
      headerName: 'Note',
      flex: 1.5,
      minWidth: 180,
      renderCell: ({ row }) => renderOptionalText(row.notes),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 90,
      getActions: ({ row }) =>
        can('delete_dispensing')
          ? [
            row.invoice_lock ? (
              renderInvoiceLock(row.invoice_lock, toast)
            ) : (
              <GridActionsCellItem
                key="delete"
                icon={<Delete sx={{ color: 'error.main' }} />}
                label={`Delete dispensing of ${row.medicine?.name ?? 'medicine'}`}
                onClick={() => handleDelete(row)}
                showInMenu={false}
              />
            ),
          ]
          : [],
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
        <Typography>Medicines dispensed during this visit</Typography>
        {can('create_dispensing') && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={openDispensingForm}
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
