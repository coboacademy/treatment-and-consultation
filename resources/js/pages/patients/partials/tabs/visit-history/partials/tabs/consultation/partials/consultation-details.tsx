import { Box, Grid, Stack, Typography } from '@mui/material';

import type { IConsultation } from '@/interfaces';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';

import DetailField from './detail-field';
import SymptomList from './symptom-list';

type Props = {
  consultation: IConsultation;
};

const ConsultationDetails = ({ consultation }: Props) => {
  const {
    weight,
    fee,
    created_by,
    created_at,
    chief_complaint,
    diagnosis,
    note,
  } = consultation;

  return (
    <Stack sx={{ gap: 3 }}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Weight">
            {weight !== null && (
              <Typography sx={{ fontWeight: 600 }}>{weight} kg</Typography>
            )}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Fee">
            {fee !== null && (
              <Typography sx={{ fontWeight: 600 }}>
                {formatPrice(fee)}
              </Typography>
            )}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Recorded By">
            {created_by && <Typography>{created_by}</Typography>}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Recorded At">
            {created_at && (
              <Typography>{formatCreatedDateTime(created_at)}</Typography>
            )}
          </DetailField>
        </Grid>
      </Grid>

      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>
        <Stack sx={{ gap: 2 }}>
          <DetailField label="Chief Complaint">
            {chief_complaint?.trim() && (
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                {chief_complaint}
              </Typography>
            )}
          </DetailField>
          <DetailField label="Diagnosis">
            {diagnosis?.trim() && (
              <Typography sx={{ fontWeight: 500, whiteSpace: 'pre-wrap' }}>
                {diagnosis}
              </Typography>
            )}
          </DetailField>
          {note?.trim() && (
            <DetailField label="Notes">
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{note}</Typography>
            </DetailField>
          )}
        </Stack>
      </Box>

      <Box>
        <Typography component="h2" variant="h6" sx={{ mb: 1.5 }}>
          Symptoms
        </Typography>
        <SymptomList consultation={consultation} />
      </Box>
    </Stack>
  );
};

export default ConsultationDetails;
