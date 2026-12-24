import { router } from '@inertiajs/react';
import {
  Delete,
  Edit,
  EventBusy,
  EventRepeat,
  HowToReg,
  OpenInNew,
  PersonOff,
  PlayArrow,
  Visibility,
} from '@mui/icons-material';
import { Chip } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type DataGridProps,
  type GridColDef,
} from '@mui/x-data-grid';

import ReasonForm from '@/components/common/reason-form';
import { useModal } from '@/components/ui/modal';
import { getAppointmentTypeLabel } from '@/config/appointment-types';
import { APPOINTMENT_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import type { IAppointment, IDoctor } from '@/interfaces';
import { formatDate, formatPhoneNumber } from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

import AppointmentForm, { type AppointmentFormMode } from './appointment-form';

type Props = Omit<DataGridProps<IAppointment>, 'rows' | 'columns'> & {
  appointments: IAppointment[];
  doctors: IDoctor[];
  today: string;
  isPatientHidden?: boolean;
  only?: string[];
};

const FORM_TITLES: Record<Exclude<AppointmentFormMode, 'create'>, string> = {
  edit: 'Edit',
  reschedule: 'Reschedule',
  view: 'View',
};

const getAppointmentName = ({ patient }: IAppointment) =>
  `appointment for ${getKhmerName(patient)}`;

const getAppointmentDetails = (appointment: IAppointment) => [
  { label: 'Patient', value: getKhmerName(appointment.patient) },
  { label: 'Date', value: formatDate(appointment.appointment_date) },
  { label: 'Time', value: appointment.appointment_time ?? '—' },
];

const AppointmentGrid = ({
  appointments,
  doctors,
  today,
  isPatientHidden = false,
  only,
  ...rest
}: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const canUpdate = can('update_appointment');
  const reloadOptions = { preserveScroll: true, preserveState: true, only };

  const openAppointmentForm = (
    mode: Exclude<AppointmentFormMode, 'create'>,
    appointment: IAppointment,
  ) => {
    openModal({
      title: `${FORM_TITLES[mode]} ${getAppointmentName(appointment)}`,
      content: (
        <AppointmentForm
          mode={mode}
          appointment={appointment}
          doctors={doctors}
          today={today}
          only={only}
        />
      ),
      config: { preventClickAway: mode !== 'view', maxWidth: '4xl' },
    });
  };

  const openCancelForm = (appointment: IAppointment) => {
    openModal({
      title: `Cancel ${getAppointmentName(appointment)}`,
      content: (
        <ReasonForm
          method="patch"
          url={route('appointments.cancel', appointment.id)}
          description="The appointment stays on record as cancelled. You can reschedule it later."
          submitLabel="Cancel appointment"
          cancelLabel="Keep appointment"
          isOptional
          only={only}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleNoShow = (appointment: IAppointment) => {
    openAlert({
      message: 'Mark this appointment as no show?',
      description: 'You can reschedule it later.',
      details: getAppointmentDetails(appointment),
      variant: 'warning',
      confirmLabel: 'Mark no show',
      onConfirm: () =>
        router.patch(
          route('appointments.no-show', appointment.id),
          {},
          reloadOptions,
        ),
    });
  };

  const handleArrive = (appointment: IAppointment) => {
    const isVaccination = appointment.type === 'vaccination';

    openAlert({
      message: isVaccination
        ? 'Mark this patient as arrived?'
        : 'Start a visit for this appointment?',
      description: isVaccination
        ? 'No visit is started for a vaccination. This cannot be undone.'
        : 'This starts an outpatient visit (OPD), or links the visit that is already open. This cannot be undone.',
      details: getAppointmentDetails(appointment),
      variant: 'info',
      confirmLabel: isVaccination ? 'Mark arrived' : 'Start visit',
      onConfirm: () =>
        router.patch(route('appointments.arrive', appointment.id)),
    });
  };

  const handleDelete = (appointment: IAppointment) => {
    openAlert({
      message: 'Delete this appointment?',
      description:
        'Delete only a booking made by mistake. This action cannot be undone.',
      details: getAppointmentDetails(appointment),
      variant: 'danger',
      confirmLabel: 'Delete appointment',
      onConfirm: () =>
        router.delete(
          route('appointments.destroy', appointment.id),
          reloadOptions,
        ),
    });
  };

  const columns: GridColDef<IAppointment>[] = [
    {
      field: 'appointment_date',
      headerName: 'Date',
      flex: 1,
      minWidth: 105,
      valueGetter: (_value, row) => formatDate(row.appointment_date),
    },
    {
      field: 'appointment_time',
      headerName: 'Time',
      flex: 1,
      minWidth: 65,
    },
    {
      field: 'patient',
      headerName: 'Patient',
      flex: 1,
      minWidth: 130,
      valueGetter: (_value, row) => getKhmerName(row.patient),
    },
    {
      field: 'phone_number',
      headerName: 'Phone',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) => formatPhoneNumber(row.patient.phone_number),
    },
    {
      field: 'type',
      headerName: 'Type',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row) => getAppointmentTypeLabel(row.type),
    },
    {
      field: 'doctor',
      headerName: 'Doctor',
      flex: 1,
      minWidth: 110,
      valueGetter: (_value, row) => row.doctor?.name ?? 'Any doctor',
    },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 110,
      renderCell: ({ row }) => {
        const isNotUpdated =
          row.status === 'scheduled' && row.appointment_date < today;
        const { label, sx } =
          APPOINTMENT_STATUS[isNotUpdated ? 'not_updated' : row.status];

        return <Chip size="small" label={label} sx={sx} />;
      },
    },
    {
      field: 'notes',
      headerName: 'Notes',
      flex: 1,
      minWidth: 100,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 160,
      getActions: ({ row }) => {
        const name = getAppointmentName(row);
        const isScheduled = row.status === 'scheduled';
        const isVaccination = row.type === 'vaccination';
        const canArrive =
          canUpdate &&
          isScheduled &&
          row.appointment_date === today &&
          (isVaccination || can('create_visit'));
        const visitId = can('view_visit') ? row.visit_id : null;

        return [
          canArrive && (
            <GridActionsCellItem
              key={`arrive-${row.id}`}
              icon={
                isVaccination ? (
                  <HowToReg sx={{ color: 'success.main' }} />
                ) : (
                  <PlayArrow sx={{ color: 'success.main' }} />
                )
              }
              label={`${isVaccination ? 'Mark arrived' : 'Start visit'}: ${name}`}
              title={isVaccination ? 'Mark arrived' : 'Start visit'}
              onClick={() => handleArrive(row)}
              showInMenu={false}
            />
          ),
          <GridActionsCellItem
            key={`view-${row.id}`}
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label={`View ${name}`}
            onClick={() => openAppointmentForm('view', row)}
            showInMenu={false}
          />,
          canUpdate && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${name}`}
              onClick={() => openAppointmentForm('edit', row)}
              showInMenu={false}
            />
          ),
          visitId !== null && (
            <GridActionsCellItem
              key={`visit-${row.id}`}
              icon={<OpenInNew />}
              label="Open visit"
              onClick={() =>
                router.visit(
                  route('patients.show', {
                    patient: row.patient.id,
                    visit: visitId,
                    section: 'visit-history',
                  }),
                )
              }
              showInMenu
            />
          ),
          canUpdate && isScheduled && (
            <GridActionsCellItem
              key={`cancel-${row.id}`}
              icon={<EventBusy />}
              label="Cancel appointment"
              onClick={() => openCancelForm(row)}
              showInMenu
            />
          ),
          canUpdate && isScheduled && row.appointment_date <= today && (
            <GridActionsCellItem
              key={`no-show-${row.id}`}
              icon={<PersonOff />}
              label="Mark no show"
              onClick={() => handleNoShow(row)}
              showInMenu
            />
          ),
          canUpdate && ['cancelled', 'no_show'].includes(row.status) && (
            <GridActionsCellItem
              key={`reschedule-${row.id}`}
              icon={<EventRepeat />}
              label="Reschedule"
              onClick={() => openAppointmentForm('reschedule', row)}
              showInMenu
            />
          ),
          can('delete_appointment') && isScheduled && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label="Delete appointment"
              onClick={() => handleDelete(row)}
              showInMenu
            />
          ),
        ].filter((action) => action !== false);
      },
    },
  ];

  return (
    <DataGrid
      {...rest}
      rows={appointments}
      columns={columns}
      columnVisibilityModel={{
        patient: !isPatientHidden,
        phone_number: !isPatientHidden,
      }}
      localeText={{ noRowsLabel: 'No appointments' }}
      disableColumnFilter
      disableColumnMenu
      disableColumnSorting
      disableRowSelectionOnClick
    />
  );
};

export default AppointmentGrid;
