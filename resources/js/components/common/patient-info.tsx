import {
  BloodtypeOutlined,
  ContentCopy,
  Male,
  PlaceOutlined,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Card,
  Chip,
  Grid,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { type ReactNode, useState } from 'react';
import { IPatient } from '@/interfaces';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { calculateAge } from '@/utils/helpers';

type Props = {
  patient: IPatient;
  compact?: boolean;
  latestWeight?: number | null;
  activeAllergies?: string[];
};

const PatientInfo = ({
  patient,
  latestWeight,
  activeAllergies = [],
}: Props) => {
  const [isPhoneCopied, setPhoneCopied] = useState(false);
  const fullName = `${patient.khmer_first_name} ${patient.khmer_last_name}`;
  const englishName = [patient.last_name, patient.first_name]
    .filter(Boolean)
    .join(' ');
  const address = [
    patient.province?.name_in_khmer,
    patient.district?.name_in_khmer,
    patient.commune?.name_in_khmer,
    patient.village?.name_in_khmer,
  ]
    .filter(Boolean)
    .join(', ');

  const copyPhoneNumber = async () => {
    try {
      await navigator.clipboard.writeText(patient.phone_number);
      setPhoneCopied(true);
      window.setTimeout(() => setPhoneCopied(false), 1600);
    } catch {
      setPhoneCopied(false);
    }
  };

  const patientDetails: ReactNode = (
    <Stack spacing={1}>
      <Stack
        direction="row"
        spacing={3}
        sx={{ flexWrap: 'wrap', rowGap: 1.5, columnGap: 3 }}
      >
        <Stack spacing={0.5} sx={{ flexShrink: 0 }}>
          <Typography variant="caption">{'Phone Number'}</Typography>
          <Stack direction="row" spacing={0.5}>
            <Typography variant="body2">
              {formatPhoneNumber(patient.phone_number) || '—'}
            </Typography>
            {patient.phone_number && (
              <Tooltip title={isPhoneCopied ? 'Copied' : 'Copy phone number'}>
                <IconButton
                  size="small"
                  aria-label={'Copy phone number'}
                  onClick={copyPhoneNumber}
                  sx={{ color: 'text.secondary', p: 0.5 }}
                >
                  <ContentCopy sx={{ fontSize: 15 }} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Stack>
        <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption">{'Address'}</Typography>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <PlaceOutlined
              sx={{ color: 'text.secondary', fontSize: 18, mt: '2px' }}
            />
            <Typography variant="body2">
              {address || patient.address || '—'}
            </Typography>
          </Stack>
        </Stack>
        {latestWeight != null && (
          <Stack spacing={0.5} sx={{ flexShrink: 0 }}>
            <Typography variant="caption">{'Weight'}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
              {latestWeight} kg
            </Typography>
          </Stack>
        )}
      </Stack>
      <Alert severity="warning" sx={{ width: '100%' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <Box component="span">Allergies:</Box>
          <Box component="span">
            {[patient.allergy, ...activeAllergies]
              .filter(Boolean)
              .join(' · ') || 'No allergy recorded'}
          </Box>
        </Box>
      </Alert>
    </Stack>
  );

  return (
    <Card
      variant="outlined"
      sx={{ borderColor: '#cfd8df', borderRadius: 1, boxShadow: 'none' }}
    >
      <Grid container sx={{ bgcolor: '#FAFAFA' }}>
        <Grid
          size={{ xs: 12, md: 4 }}
          sx={{
            borderRight: { md: '1px solid #d7d7d7' },
            borderBottom: { xs: 1, md: 0 },
            borderBottomColor: '#d7d7d7',
            bgcolor: '#fafafa',
          }}
        >
          <Stack spacing={1} sx={{ alignItems: 'start', p: 2 }}>
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 650,
              }}
            >
              {fullName}
            </Typography>
            {englishName && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {englishName}
              </Typography>
            )}
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {patient.gender === 'male' ? (
                <Chip
                  icon={<Male />}
                  size="small"
                  label="Male"
                  color="info"
                  variant="outlined"
                />
              ) : (
                <Chip
                  size="small"
                  label="Female"
                  color="error"
                  variant="outlined"
                />
              )}
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {formatDob(patient.date_of_birth)}
                <Typography component="span" variant="body2" sx={{ ml: 1 }}>
                  ({calculateAge(patient.date_of_birth)} yrs)
                </Typography>
              </Typography>
            </Stack>
            {patient.blood_group && (
              <Chip
                size="small"
                icon={<BloodtypeOutlined />}
                label={`Blood Group: ${patient.blood_group}`}
                color="error"
                variant="outlined"
              />
            )}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }} sx={{ p: 2, bgcolor: 'white' }}>
          {patientDetails}
        </Grid>
      </Grid>
    </Card>
  );
};

export default PatientInfo;
