import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Stack,
} from '@mui/material';
import { useForm } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import Select from '@/components/forms/select';
import ServerAutocomplete from '@/components/forms/server-autocomplete';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { APPOINTMENT_TYPES } from '@/config/appointment-types';
import type {
  IAppointment,
  IAppointmentFormData,
  IDoctor,
  IPatient,
} from '@/interfaces';
import { getKhmerName } from '@/utils/helpers';
import { setServerErrors } from '@/utils/server-errors';

import AppointmentDateTime from './appointment-date-time';

export type AppointmentFormMode = 'create' | 'edit' | 'reschedule' | 'view';

type Props = {
  mode: AppointmentFormMode;
  doctors: IDoctor[];
  today: string;
  appointment?: IAppointment;
  patient?: Pick<IPatient, 'id' | 'khmer_first_name' | 'khmer_last_name'>;
  only?: string[];
};

const SUBMIT_LABELS: Record<AppointmentFormMode, string> = {
  create: 'Create',
  edit: 'Save',
  reschedule: 'Reschedule',
  view: '',
};

const getDefaultAppointmentValues = ({
  mode,
  today,
  appointment,
  patient,
}: Pick<
  Props,
  'mode' | 'today' | 'appointment' | 'patient'
>): IAppointmentFormData => {
  const date = appointment?.appointment_date ?? '';

  return {
    patient_id: patient?.id ?? null,
    doctor_id: appointment?.doctor?.id ?? null,
    appointment_date: mode === 'reschedule' && date < today ? '' : date,
    appointment_time: appointment?.appointment_time ?? '',
    type: appointment?.type ?? 'consultation',
    notes: appointment?.notes ?? '',
  };
};

const getDoctorOptions = (doctors: IDoctor[], current?: IDoctor | null) => {
  const isMissing = current && !doctors.some(({ id }) => id === current.id);

  return [...doctors, ...(isMissing ? [current] : [])].map(({ id, name }) => ({
    value: id,
    label: name,
  }));
};

const getVaccinesDueText = ({ vaccines_due }: IAppointment) =>
  vaccines_due.length > 0
    ? `Vaccines due by this date: ${vaccines_due.join(', ')}`
    : 'This patient has a vaccine due by this date.';

const AppointmentForm = ({
  mode,
  doctors,
  today,
  appointment,
  patient = appointment?.patient,
  only,
}: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IAppointmentFormData>({
    defaultValues: getDefaultAppointmentValues({
      mode,
      today,
      appointment,
      patient,
    }),
  });
  const isReadOnly = mode === 'view';
  const isOnlyNotesEditable =
    mode === 'edit' && appointment?.status !== 'scheduled';
  const isBookingLocked = isReadOnly || isOnlyNotesEditable;

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      preserveScroll: true,
      preserveState: true,
      only,
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (!appointment) {
      router.post(route('appointments.store'), { ...data }, visitOptions);

      return;
    }

    if (mode === 'reschedule') {
      router.patch(
        route('appointments.reschedule', appointment.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.put(
      route('appointments.update', appointment.id),
      { ...data },
      visitOptions,
    );
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        <Stack spacing={3}>
          {errors.root?.message && (
            <Alert severity="error">{errors.root.message}</Alert>
          )}
          {appointment?.cancel_reason && (
            <Alert severity="info">
              {`Cancelled. Reason: ${appointment.cancel_reason}`}
            </Alert>
          )}
          {appointment?.has_vaccines_due && (
            <Alert severity="info">{getVaccinesDueText(appointment)}</Alert>
          )}
          {isOnlyNotesEditable && (
            <Alert severity="info">
              Only the notes can be changed on this appointment.
            </Alert>
          )}
          <ServerAutocomplete
            control={control}
            name="patient_id"
            label="Patient"
            model="patient"
            initialOption={
              patient
                ? { value: patient.id, label: getKhmerName(patient) }
                : undefined
            }
            rules={{ required: 'Please select a patient' }}
            disabled={!!patient}
          />
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Select
                control={control}
                name="type"
                label="Appointment Type"
                options={APPOINTMENT_TYPES}
                rules={{ required: 'This field is required' }}
                disabled={isBookingLocked}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Autocomplete
                control={control}
                name="doctor_id"
                label="Doctor"
                placeholder="Any doctor"
                options={getDoctorOptions(doctors, appointment?.doctor)}
                disabled={isBookingLocked}
              />
            </Grid>
          </Grid>
          <AppointmentDateTime
            control={control}
            today={today}
            readOnly={isBookingLocked}
          />
          <Textarea
            control={control}
            name="notes"
            label="Notes"
            disabled={isReadOnly}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
          variant="outlined"
          color="secondary"
        >
          {isReadOnly ? 'Close' : 'Cancel'}
        </Button>
        {!isReadOnly && (
          <Button
            type="submit"
            disabled={isProcessing}
            variant="contained"
            startIcon={<Save sx={{ fontSize: 16 }} />}
          >
            {SUBMIT_LABELS[mode]}
          </Button>
        )}
      </DialogActions>
    </Box>
  );
};

export default AppointmentForm;
