import { usePage } from '@inertiajs/react';
import { Add } from '@mui/icons-material';
import { Button, Stack, Typography } from '@mui/material';

import AppointmentForm from '@/components/appointments/appointment-form';
import AppointmentGrid from '@/components/appointments/appointment-grid';
import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatient, IPatientAppointments } from '@/interfaces';

type Props = {
  patient: IPatient;
};

const RELOAD_PROPS = ['patientAppointments', 'errors', 'flash'];

const PatientAppointmentsTab = ({ patient }: Props) => {
  const { appointments, doctors, today } = usePage<{
    patientAppointments: IPatientAppointments;
  }>().props.patientAppointments;
  const { can } = usePermissions();
  const { openModal } = useModal();

  const openAppointmentForm = () => {
    openModal({
      title: 'New Appointment',
      content: (
        <AppointmentForm
          mode="create"
          patient={patient}
          doctors={doctors}
          today={today}
          only={RELOAD_PROPS}
        />
      ),
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  return (
    <Stack sx={{ p: 2, gap: 2 }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="h6" component="h2">
          Appointments
        </Typography>
        {can('create_appointment') && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={openAppointmentForm}
          >
            New Appointment
          </Button>
        )}
      </Stack>
      <AppointmentGrid
        appointments={appointments}
        doctors={doctors}
        today={today}
        isPatientHidden
        only={RELOAD_PROPS}
        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        pageSizeOptions={[10]}
      />
    </Stack>
  );
};

export default PatientAppointmentsTab;
