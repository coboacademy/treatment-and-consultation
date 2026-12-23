import { Head, router } from '@inertiajs/react';
import KeyboardBackspaceIcon from '@mui/icons-material/KeyboardBackspace';
import EditIcon from '@mui/icons-material/Edit';
import { useForm } from 'react-hook-form';
import { useEffect } from 'react';
import ConsultationForm from './partials/consultation-form';
import type {
  IConsultation,
  IConsultationFormData,
  IPatient,
} from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';
import { Box, Button, IconButton, Paper, Typography } from '@mui/material';
const ShowConsultation = ({
  patient,
  consultation,
}: {
  patient: IPatient;
  consultation: IConsultation;
}) => {
  const { can } = usePermissions();
  const { control, reset } = useForm<IConsultationFormData>();
  useEffect(() => {
    reset({
      weight: consultation.weight,
      chief_complaint: consultation.chief_complaint,
      respiratory_system_symptoms:
        consultation.respiratory_system_symptoms ?? [],
      respiratory_system_others_note:
        consultation.respiratory_system_others_note ?? '',
      cardiovascular_symptoms: consultation.cardiovascular_symptoms ?? [],
      cardiovascular_others_note: consultation.cardiovascular_others_note ?? '',
      neurological_symptoms: consultation.neurological_symptoms ?? [],
      neurological_others_note: consultation.neurological_others_note ?? '',
      musculoskeletal_symptoms: consultation.musculoskeletal_symptoms ?? [],
      musculoskeletal_others_note:
        consultation.musculoskeletal_others_note ?? '',
      digestive_symptoms: consultation.digestive_symptoms ?? [],
      digestive_others_note: consultation.digestive_others_note ?? '',
      renal_reproductive_symptoms:
        consultation.renal_reproductive_symptoms ?? [],
      renal_reproductive_others_note:
        consultation.renal_reproductive_others_note ?? '',
      skin_symptoms: consultation.skin_symptoms ?? [],
      skin_others_note: consultation.skin_others_note ?? '',
      eye_symptoms: consultation.eye_symptoms ?? [],
      eye_others_note: consultation.eye_others_note ?? '',
      ear_symptoms: consultation.ear_symptoms ?? [],
      ear_others_note: consultation.ear_others_note ?? '',
      nose_symptoms: consultation.nose_symptoms ?? [],
      nose_others_note: consultation.nose_others_note ?? '',
      throat_symptoms: consultation.throat_symptoms ?? [],
      throat_others_note: consultation.throat_others_note ?? '',
      psychology_symptoms: consultation.psychology_symptoms ?? [],
      psychology_others_note: consultation.psychology_others_note ?? '',
      diagnosis: consultation.diagnosis ?? '',
      note: consultation.note ?? '',
      fee: consultation.fee,
    });
  }, [consultation, reset]);
  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Head title="Consultation Details" />
      <Box
        sx={{
          borderBottom: '1px solid #cbd5e1',
          bgcolor: '#fff',
          px: 4,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() =>
              router.visit(
                `/patients/${patient.id}?visit=${consultation.visit_id}&tab=consultation`,
              )
            }
            size="small"
            aria-label="Go back"
            sx={{ color: 'text.secondary' }}
          >
            <KeyboardBackspaceIcon />
          </IconButton>
          <Box>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700, color: 'text.primary' }}
            >
              Consultation Details
            </Typography>
            <Typography
              variant="body1"
              sx={{ display: 'flex', gap: 0.5, color: 'text.secondary' }}
            >
              <span>Patient</span>
              <Box component="span" sx={{ fontWeight: 500 }}>
                {patient.khmer_last_name} {patient.khmer_first_name}
              </Box>
            </Typography>
          </Box>
        </Box>
        {can('update_consultation') && (
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={() =>
              router.visit(
                `/patients/${patient.id}/consultations/${consultation.id}/edit`,
              )
            }
          >
            Edit
          </Button>
        )}
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        <Box sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <ConsultationForm control={control} viewOnly />
          </Paper>
        </Box>
      </Box>
    </Box>
  );
};
export default ShowConsultation;
