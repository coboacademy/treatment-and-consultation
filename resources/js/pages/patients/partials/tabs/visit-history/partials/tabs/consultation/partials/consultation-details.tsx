import { type ReactNode } from 'react';
import { Box, Chip, Grid, Stack, Typography } from '@mui/material';

import { type IConsultation } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';

import {
  cardiovascularSymptoms,
  digestiveSymptoms,
  earSymptoms,
  eyeSymptoms,
  musculoskeletalSymptoms,
  neurologicalSymptoms,
  noseSymptoms,
  psychologySymptoms,
  renalReproductiveSymptoms,
  respiratorySymptoms,
  skinSymptoms,
  throatSymptoms,
  type OptionType,
} from '../consultation-template';

type SymptomKey =
  | 'respiratory_system_symptoms'
  | 'cardiovascular_symptoms'
  | 'neurological_symptoms'
  | 'musculoskeletal_symptoms'
  | 'digestive_symptoms'
  | 'renal_reproductive_symptoms'
  | 'skin_symptoms'
  | 'eye_symptoms'
  | 'ear_symptoms'
  | 'nose_symptoms'
  | 'throat_symptoms'
  | 'psychology_symptoms';

type NoteKey =
  | 'respiratory_system_others_note'
  | 'cardiovascular_others_note'
  | 'neurological_others_note'
  | 'musculoskeletal_others_note'
  | 'digestive_others_note'
  | 'renal_reproductive_others_note'
  | 'skin_others_note'
  | 'eye_others_note'
  | 'ear_others_note'
  | 'nose_others_note'
  | 'throat_others_note'
  | 'psychology_others_note';

type SymptomGroup = {
  title: string;
  name: SymptomKey;
  noteName: NoteKey;
  options: OptionType[];
};

type Props = {
  consultation: IConsultation;
};

const SYMPTOM_GROUPS: SymptomGroup[] = [
  {
    title: 'Respiratory',
    name: 'respiratory_system_symptoms',
    noteName: 'respiratory_system_others_note',
    options: respiratorySymptoms,
  },
  {
    title: 'Cardiovascular',
    name: 'cardiovascular_symptoms',
    noteName: 'cardiovascular_others_note',
    options: cardiovascularSymptoms,
  },
  {
    title: 'Neurological',
    name: 'neurological_symptoms',
    noteName: 'neurological_others_note',
    options: neurologicalSymptoms,
  },
  {
    title: 'Musculoskeletal',
    name: 'musculoskeletal_symptoms',
    noteName: 'musculoskeletal_others_note',
    options: musculoskeletalSymptoms,
  },
  {
    title: 'Digestive',
    name: 'digestive_symptoms',
    noteName: 'digestive_others_note',
    options: digestiveSymptoms,
  },
  {
    title: 'Renal / Reproductive',
    name: 'renal_reproductive_symptoms',
    noteName: 'renal_reproductive_others_note',
    options: renalReproductiveSymptoms,
  },
  {
    title: 'Skin',
    name: 'skin_symptoms',
    noteName: 'skin_others_note',
    options: skinSymptoms,
  },
  {
    title: 'Eye',
    name: 'eye_symptoms',
    noteName: 'eye_others_note',
    options: eyeSymptoms,
  },
  {
    title: 'Ear',
    name: 'ear_symptoms',
    noteName: 'ear_others_note',
    options: earSymptoms,
  },
  {
    title: 'Nose',
    name: 'nose_symptoms',
    noteName: 'nose_others_note',
    options: noseSymptoms,
  },
  {
    title: 'Throat',
    name: 'throat_symptoms',
    noteName: 'throat_others_note',
    options: throatSymptoms,
  },
  {
    title: 'Psychology',
    name: 'psychology_symptoms',
    noteName: 'psychology_others_note',
    options: psychologySymptoms,
  },
];

const fallbackLabel = (value: string) =>
  value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (character: string) => character.toUpperCase());

const hasValue = (value: string | number | null | undefined) =>
  value !== null && value !== undefined && String(value).trim() !== '';

const DetailField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      variant="caption"
      component="span"
      sx={{
        display: 'block',
        mb: 0.5,
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: 'text.secondary',
      }}
    >
      {label}
    </Typography>
    <Box sx={{ minWidth: 0 }}>{children}</Box>
  </Box>
);

const EmptyValue = () => (
  <Typography component="span" color="text.disabled">
    &mdash;
  </Typography>
);

const VALUE_CHIP_SX = {
  height: 'auto',
  maxWidth: '100%',
  fontSize: '0.78rem',
  fontWeight: 500,
  '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 },
};

const ValueChip = ({
  label,
  tone = 'default',
}: {
  label: string;
  tone?: 'default' | 'normal' | 'note';
}) => {
  if (tone === 'normal') {
    return (
      <Chip
        size="small"
        label={label}
        color="success"
        variant="outlined"
        sx={VALUE_CHIP_SX}
      />
    );
  }

  if (tone === 'note') {
    return (
      <Chip
        size="small"
        label={label}
        variant="outlined"
        sx={{
          ...VALUE_CHIP_SX,
          fontStyle: 'italic',
          borderColor: 'divider',
          color: 'text.secondary',
        }}
      />
    );
  }

  return (
    <Chip
      size="small"
      label={label}
      variant="outlined"
      sx={{
        ...VALUE_CHIP_SX,
        bgcolor: 'action.hover',
        borderColor: 'divider',
        color: 'text.primary',
      }}
    />
  );
};

const ConsultationDetails = ({ consultation }: Props) => {
  const selectedGroups = SYMPTOM_GROUPS.map((group) => {
    const selected = consultation[group.name] ?? [];
    const note = (consultation[group.noteName] ?? '').trim();

    return { ...group, selected, note };
  }).filter((group) => group.selected.length > 0 || group.note);

  return (
    <Stack sx={{ gap: 3 }}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Weight">
            {hasValue(consultation.weight) ? (
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {consultation.weight} kg
              </Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Fee">
            {hasValue(consultation.fee) ? (
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                ${consultation.fee?.toFixed(2)}
              </Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Recorded By">
            {consultation.created_by ? (
              <Typography variant="body1">{consultation.created_by}</Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <DetailField label="Recorded At">
            {consultation.created_at ? (
              <Typography variant="body1">
                {formatCreatedDateTime(consultation.created_at)}
              </Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
        </Grid>
      </Grid>

      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          p: 2,
        }}
      >
        <Stack sx={{ gap: 2 }}>
          <DetailField label="Chief Complaint">
            {consultation.chief_complaint?.trim() ? (
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {consultation.chief_complaint}
              </Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
          <DetailField label="Diagnosis">
            {consultation.diagnosis?.trim() ? (
              <Typography
                variant="body1"
                sx={{ fontWeight: 500, whiteSpace: 'pre-wrap' }}
              >
                {consultation.diagnosis}
              </Typography>
            ) : (
              <EmptyValue />
            )}
          </DetailField>
          {consultation.note?.trim() && (
            <DetailField label="Notes">
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {consultation.note}
              </Typography>
            </DetailField>
          )}
        </Stack>
      </Box>

      <Box>
        <Typography component="h2" variant="h6" sx={{ mb: 1.5 }}>
          Symptoms
        </Typography>
        {selectedGroups.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No symptoms recorded.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {selectedGroups.map((group) => (
              <Grid key={group.name} size={{ xs: 12, sm: 6, md: 4 }}>
                <Box
                  sx={{
                    height: '100%',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    p: 2,
                    minWidth: 0,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {group.title}
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 0.75,
                      mt: 1,
                    }}
                  >
                    {group.selected.map((value) => {
                      const isNormal = value === 'NORMAL';
                      const label =
                        group.options.find((option) => option.value === value)
                          ?.label ?? fallbackLabel(value);

                      return (
                        <ValueChip
                          key={value}
                          label={label}
                          tone={isNormal ? 'normal' : 'default'}
                        />
                      );
                    })}
                    {group.note && (
                      <ValueChip label={`Others: ${group.note}`} tone="note" />
                    )}
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Stack>
  );
};

export default ConsultationDetails;
