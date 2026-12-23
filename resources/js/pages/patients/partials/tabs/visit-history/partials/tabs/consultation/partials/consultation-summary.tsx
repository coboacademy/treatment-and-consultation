import { type ReactNode } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { Box, Chip, DialogContent, Typography } from '@mui/material';

import { type IConsultationFormData } from '@/interfaces';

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

type Props = {
  control: Control<IConsultationFormData>;
};

const fallbackLabel = (value: string) =>
  value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (character: string) => character.toUpperCase());

const hasValue = (value: string | number | null | undefined) =>
  value !== null && value !== undefined && String(value).trim() !== '';

const SummaryRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: 1,
      py: 0.75,
      '&:not(:last-of-type)': {
        borderBottom: (theme) => `1px dashed ${theme.palette.divider}`,
      },
    }}
  >
    <Typography
      sx={{
        flexShrink: 0,
        width: { xs: 92, sm: 132 },
        pt: 0.25,
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: 'text.secondary',
      }}
    >
      {label}
    </Typography>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, minWidth: 0 }}>
      {children}
    </Box>
  </Box>
);

const VALUE_CHIP_SX = {
  height: 'auto',
  minHeight: 22,
  maxWidth: '100%',
  py: 0.25,
  fontSize: '0.72rem',
  '& .MuiChip-label': { whiteSpace: 'normal', py: 0 },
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
        sx={{
          ...VALUE_CHIP_SX,
          fontWeight: 600,
          bgcolor: (theme) => theme.alpha(theme.palette.success.main, 0.08),
          color: 'success.dark',
          border: (theme) => `1px solid ${theme.palette.success.light}`,
        }}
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
      sx={{
        ...VALUE_CHIP_SX,
        fontWeight: 500,
        bgcolor: 'action.hover',
        color: 'text.primary',
        border: (theme) => `1px solid ${theme.palette.divider}`,
      }}
    />
  );
};

const ConsultationSummary = ({ control }: Props) => {
  const values = useWatch({ control });

  const selectedGroups = SYMPTOM_GROUPS.map((group) => {
    const selected = values[group.name] ?? [];
    const note = (values[group.noteName] ?? '').trim();

    return { ...group, selected, note };
  }).filter((group) => group.selected.length > 0 || group.note);

  const itemCount =
    selectedGroups.reduce(
      (total, group) => total + group.selected.length + (group.note ? 1 : 0),
      0,
    ) +
    (hasValue(values.weight) ? 1 : 0) +
    (hasValue(values.fee) ? 1 : 0) +
    (values.chief_complaint?.trim() ? 1 : 0) +
    (values.diagnosis?.trim() ? 1 : 0) +
    (values.note?.trim() ? 1 : 0);
  const isEmpty = itemCount === 0;

  return (
    <DialogContent
      sx={{
        borderTop: (theme) => `1px solid ${theme.palette.divider}`,
        px: 2,
        py: 1,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          display: 'block',
          mb: 1,
          color: 'text.secondary',
          fontWeight: 500,
        }}
      >
        {itemCount > 0 ? `${itemCount} selected` : 'Nothing selected yet'}
      </Typography>

      {isEmpty && (
        <Typography variant="body2" sx={{ py: 1.5, color: 'text.secondary' }}>
          Select symptoms or fill in the fields below — choices will appear
          here.
        </Typography>
      )}

      {(hasValue(values.weight) || hasValue(values.fee)) && (
        <SummaryRow label="Basic">
          {hasValue(values.weight) && (
            <ValueChip label={`Weight: ${values.weight} kg`} />
          )}
          {hasValue(values.fee) && <ValueChip label={`Fee: $${values.fee}`} />}
        </SummaryRow>
      )}

      {values.chief_complaint?.trim() && (
        <SummaryRow label="Complaint">
          <Chip
            size="small"
            label={values.chief_complaint}
            sx={{
              height: 'auto',
              minHeight: 22,
              py: 0.25,
              fontSize: '0.75rem',
              bgcolor: 'action.hover',
              color: 'text.primary',
              border: (theme) => `1px solid ${theme.palette.divider}`,
              '& .MuiChip-label': { whiteSpace: 'normal' },
            }}
          />
        </SummaryRow>
      )}

      {selectedGroups.map((group) => (
        <SummaryRow key={group.name} label={group.title}>
          {group.selected.map((value) => {
            const isNormal = value === 'NORMAL';
            const label =
              group.options.find((option) => option.value === value)?.label ??
              fallbackLabel(value);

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
        </SummaryRow>
      ))}

      {values.diagnosis?.trim() && (
        <SummaryRow label="Diagnosis">
          <Chip
            size="small"
            label={values.diagnosis}
            sx={{
              height: 'auto',
              minHeight: 22,
              py: 0.25,
              fontSize: '0.75rem',
              fontWeight: 500,
              bgcolor: (theme) => theme.alpha(theme.palette.info.main, 0.08),
              color: 'primary.dark',
              border: (theme) => `1px solid ${theme.palette.primary.light}`,
              '& .MuiChip-label': { whiteSpace: 'normal' },
            }}
          />
        </SummaryRow>
      )}

      {values.note?.trim() && (
        <SummaryRow label="Notes">
          <ValueChip label={values.note} tone="note" />
        </SummaryRow>
      )}
    </DialogContent>
  );
};

export default ConsultationSummary;
