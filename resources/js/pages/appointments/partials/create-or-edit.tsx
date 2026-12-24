import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Stack,
} from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Select from '@/components/forms/select';
import ServerAutocomplete from '@/components/forms/server-autocomplete';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { APPOINTMENT_TYPES } from '@/config/appointment-types';
import type { IAppointment, IAppointmentFormData } from '@/interfaces';
import { getKhmerName } from '@/utils/helpers';

import AppointmentDateTime from './appointment-date-time';

type Props = {
  appointment?: IAppointment;
  readOnly?: boolean;
};

const getDefaultAppointmentValues = (
  appointment?: IAppointment,
): IAppointmentFormData => ({
  patient_id: appointment?.patient?.id ?? null,
  appointment_date: appointment?.appointment_date ?? '',
  appointment_time: appointment?.appointment_time ?? '',
  type: appointment?.type ?? 'consultation',
  notes: appointment?.notes ?? '',
});

const AppointmentForm = ({ appointment, readOnly = false }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const patient = appointment?.patient;
  const { control, handleSubmit, setError } = useForm<IAppointmentFormData>({
    defaultValues: getDefaultAppointmentValues(appointment),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IAppointmentFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (appointment) {
      router.put(
        route('appointments.update', appointment.id),
        { ...data, status: appointment.status },
        visitOptions,
      );

      return;
    }

    router.post(route('appointments.store'), { ...data }, visitOptions);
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
            disabled={!!appointment}
          />
          <Select
            control={control}
            name="type"
            label="Appointment Type"
            options={APPOINTMENT_TYPES}
            rules={{ required: 'This field is required' }}
            disabled={readOnly}
          />
          <AppointmentDateTime control={control} readOnly={readOnly} />
          <Textarea
            control={control}
            name="notes"
            label="Notes"
            disabled={readOnly}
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
          {readOnly ? 'Close' : 'Cancel'}
        </Button>
        {!readOnly && (
          <Button
            type="submit"
            disabled={isProcessing}
            variant="contained"
            startIcon={<Save sx={{ fontSize: 16 }} />}
          >
            {appointment ? 'Save' : 'Create'}
          </Button>
        )}
      </DialogActions>
    </Box>
  );
};

export default AppointmentForm;
