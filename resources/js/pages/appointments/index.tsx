import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import { Box, Button, Chip, MenuItem, TextField, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { APPOINTMENT_STATUS } from '@/config/status-badges';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IAppointment, IPagination } from '@/interfaces';
import { formatDate } from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

import { APPOINTMENT_TYPES } from './partials/appointment-types';
import AppointmentForm from './partials/create-or-edit';

type Props = {
  appointments: IPagination<IAppointment>;
  search: string | null;
  date: string | null;
  status: string | null;
};

type Filters = {
  date?: string;
  status?: string;
};

const getAppointmentName = ({ patient }: IAppointment) =>
  patient ? `appointment for ${getKhmerName(patient)}` : 'appointment';

const AppointmentList = ({ appointments, search, date, status }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('appointments.index');
  const filters: Filters = {
    ...(date && { date }),
    ...(status && { status }),
  };
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
    extraParams: filters,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
    extraParams: filters,
  });

  const applyFilters = (changes: Filters) => {
    const params = { search: searchTerm, ...filters, ...changes };

    router.get(
      indexUrl,
      Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
      { preserveState: true, replace: true },
    );
  };

  const openAppointmentForm = (appointment?: IAppointment) => {
    openModal({
      title: appointment
        ? `Edit ${getAppointmentName(appointment)}`
        : 'New Appointment',
      content: <AppointmentForm appointment={appointment} />,
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  const openAppointmentDetail = (appointment: IAppointment) => {
    openModal({
      title: `View ${getAppointmentName(appointment)}`,
      content: <AppointmentForm appointment={appointment} readOnly />,
      config: { maxWidth: '4xl' },
    });
  };

  const handleDelete = (appointment: IAppointment) => {
    openAlert({
      message: `Delete ${getAppointmentName(appointment)}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete appointment',
      onConfirm: () =>
        router.delete(route('appointments.destroy', appointment.id)),
    });
  };

  const columns: GridColDef<IAppointment>[] = [
    {
      field: 'patient',
      headerName: 'Patient',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) =>
        row.patient ? getKhmerName(row.patient) : null,
    },
    {
      field: 'appointment_date',
      headerName: 'Date',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) => formatDate(row.appointment_date),
    },
    {
      field: 'appointment_time',
      headerName: 'Time',
      flex: 1,
      minWidth: 90,
    },
    {
      field: 'type',
      headerName: 'Type',
      flex: 1,
      minWidth: 130,
      valueGetter: (_value, row) =>
        APPOINTMENT_TYPES.find(({ value }) => value === row.type)?.label ??
        row.type,
    },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 120,
      renderCell: ({ row }) => {
        const badge = APPOINTMENT_STATUS[row.status];

        return (
          <Chip size="small" label={badge?.label ?? row.status} sx={badge?.sx} />
        );
      },
    },
    {
      field: 'notes',
      headerName: 'Notes',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'has_vaccine_alerts',
      headerName: 'Vaccine',
      flex: 1,
      minWidth: 110,
      renderCell: ({ row }) =>
        row.has_vaccine_alerts && (
          <Chip size="small" color="error" label="Due soon" />
        ),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          <GridActionsCellItem
            key={`view-${row.id}`}
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label={`View ${getAppointmentName(row)}`}
            onClick={() => openAppointmentDetail(row)}
            showInMenu={false}
          />,
          can('update_appointment') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${getAppointmentName(row)}`}
              onClick={() => openAppointmentForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_appointment') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${getAppointmentName(row)}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Appointment List" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="h5">Appointment List</Typography>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <DatePicker
              defaultValue={date ? dayjs(date) : null}
              format="DD/MM/YYYY"
              onAccept={(value) =>
                applyFilters({
                  date: value?.isValid() ? value.format('YYYY-MM-DD') : '',
                })
              }
              slotProps={{
                field: { clearable: true },
                textField: {
                  size: 'small',
                  slotProps: { htmlInput: { 'aria-label': 'Filter by date' } },
                  sx: { width: 180 },
                },
              }}
            />
            <TextField
              select
              value={status ?? ''}
              onChange={(e) => applyFilters({ status: e.target.value })}
              slotProps={{
                select: { displayEmpty: true },
                htmlInput: { 'aria-label': 'Filter by status' },
              }}
              sx={{ width: 150 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {Object.entries(APPOINTMENT_STATUS).map(([value, { label }]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <SearchBar
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search appointments"
            />
            {can('create_appointment') && (
              <Button
                onClick={() => openAppointmentForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Appointment
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={appointments.data}
            columns={columns}
            rowCount={appointments.total}
            paginationMode="server"
            paginationModel={{
              page: appointments.current_page - 1,
              pageSize: appointments.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[appointments.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default AppointmentList;
