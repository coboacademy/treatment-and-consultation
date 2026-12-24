import { Head, router } from '@inertiajs/react';
import { ArrowBack, Edit, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { usePermissions } from '@/hooks/use-permissions';
import type {
  IConsultation,
  IConsultationFormData,
  IPatient,
} from '@/interfaces';
import { getKhmerName } from '@/utils/helpers';
import { setServerErrors } from '@/utils/server-errors';

import ConsultationDetails from './consultation-details';
import ConsultationForm from './consultation-form';

type Props = {
  patient: IPatient;
  visitId?: number | null;
  consultation?: IConsultation;
  viewOnly?: boolean;
};

const getDefaultConsultationValues = (
  record?: IConsultation,
): IConsultationFormData => ({
  weight: record?.weight ?? null,
  chief_complaint: record?.chief_complaint ?? '',
  respiratory_system_symptoms: record?.respiratory_system_symptoms ?? [],
  respiratory_system_others_note: record?.respiratory_system_others_note ?? '',
  cardiovascular_symptoms: record?.cardiovascular_symptoms ?? [],
  cardiovascular_others_note: record?.cardiovascular_others_note ?? '',
  neurological_symptoms: record?.neurological_symptoms ?? [],
  neurological_others_note: record?.neurological_others_note ?? '',
  musculoskeletal_symptoms: record?.musculoskeletal_symptoms ?? [],
  musculoskeletal_others_note: record?.musculoskeletal_others_note ?? '',
  digestive_symptoms: record?.digestive_symptoms ?? [],
  digestive_others_note: record?.digestive_others_note ?? '',
  renal_reproductive_symptoms: record?.renal_reproductive_symptoms ?? [],
  renal_reproductive_others_note: record?.renal_reproductive_others_note ?? '',
  skin_symptoms: record?.skin_symptoms ?? [],
  skin_others_note: record?.skin_others_note ?? '',
  eye_symptoms: record?.eye_symptoms ?? [],
  eye_others_note: record?.eye_others_note ?? '',
  ear_symptoms: record?.ear_symptoms ?? [],
  ear_others_note: record?.ear_others_note ?? '',
  nose_symptoms: record?.nose_symptoms ?? [],
  nose_others_note: record?.nose_others_note ?? '',
  throat_symptoms: record?.throat_symptoms ?? [],
  throat_others_note: record?.throat_others_note ?? '',
  psychology_symptoms: record?.psychology_symptoms ?? [],
  psychology_others_note: record?.psychology_others_note ?? '',
  diagnosis: record?.diagnosis ?? '',
  note: record?.note ?? '',
  fee: record?.fee ?? null,
});

const ConsultationPage = ({
  patient,
  visitId,
  consultation,
  viewOnly = false,
}: Props) => {
  const { can } = usePermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IConsultationFormData>({
    defaultValues: getDefaultConsultationValues(consultation),
  });
  const title = viewOnly
    ? 'Consultation Details'
    : consultation
      ? 'Edit Consultation'
      : 'New Consultation';
  const backUrl = route('patients.show', {
    patient: patient.id,
    visit: consultation?.visit_id ?? visitId ?? undefined,
    tab: 'consultation',
  });

  const handleBack = () => router.visit(backUrl);

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: handleBack,
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (consultation) {
      router.put(
        route('patients.consultations.update', [patient.id, consultation.id]),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.consultations.store', patient.id),
      { ...data, visit_id: visitId },
      visitOptions,
    );
  });

  return (
    <Stack sx={{ p: 3, height: '100%', gap: 3 }}>
      <Head title={title} />
      <Stack direction="row" sx={{ alignItems: 'center', gap: 2 }}>
        <IconButton size="small" aria-label="Go back" onClick={handleBack}>
          <ArrowBack fontSize="small" />
        </IconButton>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" component="h1">
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Patient {getKhmerName(patient)}
          </Typography>
        </Box>
        {viewOnly && consultation && can('update_consultation') && (
          <Button
            variant="contained"
            startIcon={<Edit sx={{ fontSize: 16 }} />}
            onClick={() =>
              router.visit(
                route('patients.consultations.edit', [
                  patient.id,
                  consultation.id,
                ]),
              )
            }
          >
            Edit
          </Button>
        )}
      </Stack>
      <Card sx={{ p: 2, minHeight: 0, overflowY: 'auto' }}>
        {viewOnly && consultation ? (
          <ConsultationDetails consultation={consultation} />
        ) : (
          <Box component="form" onSubmit={onSubmit} noValidate>
            {errors.root?.message && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {errors.root.message}
              </Alert>
            )}
            <ConsultationForm
              control={control}
              invoiceLock={consultation?.invoice_lock}
            />
            <Stack
              direction="row"
              sx={{ justifyContent: 'flex-end', gap: 1, mt: 3 }}
            >
              <Button
                type="button"
                variant="outlined"
                color="secondary"
                onClick={handleBack}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isProcessing}
                startIcon={<Save sx={{ fontSize: 16 }} />}
              >
                {consultation ? 'Save' : 'Create'}
              </Button>
            </Stack>
          </Box>
        )}
      </Card>
    </Stack>
  );
};

export default ConsultationPage;
