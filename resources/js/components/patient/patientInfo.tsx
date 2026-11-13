import {
  Avatar,
  Box,
  Card,
  CardContent,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IPatient } from '@/interfaces/IPatient';
import { formatDob, calculateAge } from '@/utils/date';

type InfoItemProps = {
  label: string;
  value: ReactNode;
};

const InfoItem = ({ label, value }: InfoItemProps) => (
  <Stack spacing={0.25}>
    <Typography variant="caption" color="textSecondary">
      {label}
    </Typography>
    <Typography variant="body1" color="textPrimary">
      {value ?? '—'}
    </Typography>
  </Stack>
);

const Gender = ({ gender }: { gender: string }) => {
  const { t } = useTranslation();
  return (
    <Typography
      sx={{
        textTransform: 'capitalize',
        color: gender == 'male' ? 'info.main' : 'error.main',
      }}
      component="span"
    >
      {t(gender === 'male' ? 'patients.form.male' : 'patients.form.female')}
    </Typography>
  );
};

type Props = {
  patient: IPatient;
  className?: string;
  gridClassName?: string;
  compact?: boolean;
  latestWeight?: number | null;
};

const PatientInfo = ({ patient, compact = false, latestWeight }: Props) => {
  const { t } = useTranslation();
  const [isMinimized, setIsMinimized] = useState(false);
  const fullName = `${patient.khmer_first_name} ${patient.khmer_last_name}`;

  return (
    <Card variant="outlined" sx={{ height: 'fit-content' }}>
      {isMinimized ? (
        <CardContent
          sx={{
            p: compact ? 2 : 2.5,
            '&:last-child': { pb: compact ? 2 : 2.5 },
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 40,
                height: 40,
                bgcolor: 'primary.light',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              {patient.khmer_first_name?.charAt(0)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="body1"
                noWrap
                sx={{ fontWeight: 600, fontFamily: 'var(--font-khmer)' }}
              >
                {fullName}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {patient.phone_number ?? '—'}
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }} />
            <IconButton
              size="small"
              onClick={() => setIsMinimized(false)}
              aria-label={t('patients.info.showDetails')}
              sx={{ color: 'text.secondary' }}
            >
              <ExpandMore />
            </IconButton>
          </Stack>
        </CardContent>
      ) : (
        <CardContent
          sx={{
            position: 'relative',
            p: compact ? 2 : 3,
            '&:last-child': { pb: compact ? 2 : 3 },
          }}
        >
          <IconButton
            size="small"
            onClick={() => setIsMinimized(true)}
            aria-label={t('patients.info.hideDetails')}
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              color: 'text.secondary',
            }}
          >
            <ExpandLess />
          </IconButton>
          <Grid container spacing={2} sx={{ pr: 4 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.info.khmerName')}
                value={`${patient.khmer_first_name} ${patient.khmer_last_name}`}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.info.englishName')}
                value={
                  patient.first_name
                    ? `${patient.last_name ?? ''} ${patient.first_name}`.trim()
                    : null
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.dateOfBirth')}
                value={`${formatDob(patient.date_of_birth)} (${t('patients.info.yrs', { age: calculateAge(patient.date_of_birth) })})`}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.phoneNumber')}
                value={patient.phone_number}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('common.gender')}
                value={<Gender gender={patient.gender} />}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.bloodGroup')}
                value={patient.blood_group}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.nationalId')}
                value={patient.national_id}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.address')}
                value={
                  [
                    patient.province?.name_in_khmer,
                    patient.district?.name_in_khmer,
                    patient.commune?.name_in_khmer,
                    patient.village?.name_in_khmer,
                  ]
                    .filter(Boolean)
                    .join(', ') || patient.address
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.form.allergy')}
                value={patient.allergy}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <InfoItem
                label={t('patients.info.weight')}
                value={latestWeight != null ? `${latestWeight} kg` : null}
              />
            </Grid>
          </Grid>
        </CardContent>
      )}
    </Card>
  );
};

export default PatientInfo;
