import { Link, router } from '@inertiajs/react';
import {
  CalendarMonth,
  MoveToInbox,
  PersonAdd,
  PlayArrow,
} from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import { useState, type ElementType } from 'react';
import { useForm } from 'react-hook-form';

import AppointmentForm from '@/components/appointments/appointment-form';
import ServerAutocomplete from '@/components/forms/server-autocomplete';
import PatientForm from '@/components/patients/patient-form';
import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { IDoctor } from '@/interfaces';

type Props = {
  today: string;
  doctors: IDoctor[] | null;
};

const StartVisit = () => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<{
    patient_id: number | null;
  }>({
    defaultValues: { patient_id: null },
  });

  const onSubmit = handleSubmit(({ patient_id }) => {
    if (!patient_id) {
      return;
    }

    router.post(
      route('patients.visits.store', patient_id),
      {},
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: () =>
          setError('patient_id', { message: 'Unable to start this visit.' }),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" noValidate onSubmit={onSubmit}>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography>
            Confirm the patient to start a new outpatient visit (OPD).
          </Typography>
          <ServerAutocomplete
            model="patient"
            name="patient_id"
            label="Patient"
            control={control}
            rules={{ required: 'Please select a patient' }}
            disabled={isProcessing}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          variant="outlined"
          color="secondary"
          disabled={isProcessing}
          onClick={closeModal}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          type="submit"
          disabled={isProcessing}
          startIcon={<PlayArrow />}
        >
          Start visit
        </Button>
      </DialogActions>
    </Box>
  );
};

const QuickActions = ({ doctors, today }: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const patientAccess = can('view_patient');

  return (
    <Stack
      direction="row"
      sx={{ gap: 1, flexWrap: 'wrap', '&:empty': { display: 'none' } }}
    >
      {patientAccess && can('create_patient') && (
        <Button
          variant="contained"
          startIcon={<PersonAdd />}
          onClick={() =>
            openModal({
              title: 'New Patient',
              content: <PatientForm />,
              config: { preventClickAway: true, maxWidth: '4xl' },
            })
          }
        >
          New Patient
        </Button>
      )}
      {doctors && can('create_appointment') && (
        <Button
          variant="outlined"
          startIcon={<CalendarMonth />}
          onClick={() =>
            openModal({
              title: 'New Appointment',
              content: (
                <AppointmentForm
                  mode="create"
                  doctors={doctors}
                  today={today}
                />
              ),
              config: { preventClickAway: true, maxWidth: '4xl' },
            })
          }
        >
          New Appointment
        </Button>
      )}
      {patientAccess && can('view_visit') && can('create_visit') && (
        <Button
          variant="outlined"
          startIcon={<PlayArrow />}
          onClick={() =>
            openModal({
              title: 'Start Visit',
              content: <StartVisit />,
              config: { preventClickAway: true, maxWidth: 'sm' },
            })
          }
        >
          Start Visit
        </Button>
      )}
      {can('view_stock') && can('receive_purchase') && (
        <Button
          variant="outlined"
          component={Link as ElementType}
          href={route('purchases.create')}
          startIcon={<MoveToInbox />}
        >
          Receive Stock
        </Button>
      )}
    </Stack>
  );
};

export default QuickActions;
