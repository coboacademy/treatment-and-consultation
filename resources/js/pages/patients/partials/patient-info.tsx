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
import { useState } from 'react';

import type { IPatient } from '@/interfaces';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { calculateAge } from '@/utils/helpers';

type Props = {
  patient: IPatient;
  latestWeight?: number | null;
  activeAllergies?: string[];
};

type PatientIdentityProps = {
  patient: IPatient;
};

type PatientDetailsProps = {
  patient: IPatient;
  latestWeight?: number | null;
  activeAllergies: string[];
};

type PhoneNumberFieldProps = {
  phoneNumber: string;
};

const getKhmerName = (patient: IPatient) =>
  `${patient.khmer_first_name} ${patient.khmer_last_name}`;

const getEnglishName = (patient: IPatient) =>
  [patient.last_name, patient.first_name].filter(Boolean).join(' ');

const getAddress = (patient: IPatient) =>
  [
    patient.province?.name_in_khmer,
    patient.district?.name_in_khmer,
    patient.commune?.name_in_khmer,
    patient.village?.name_in_khmer,
  ]
    .filter(Boolean)
    .join(', ');

const getAllergies = (patient: IPatient, activeAllergies: string[]) =>
  [patient.allergy, ...activeAllergies].filter(Boolean).join(' · ') ||
  'No allergy recorded';

const PhoneNumberField = ({ phoneNumber }: PhoneNumberFieldProps) => {
  const [isPhoneCopied, setPhoneCopied] = useState(false);

  const copyPhoneNumber = async () => {
    try {
      await navigator.clipboard.writeText(phoneNumber);
      setPhoneCopied(true);
      window.setTimeout(() => setPhoneCopied(false), 1600);
    } catch {
      setPhoneCopied(false);
    }
  };

  return (
    <Stack spacing={0.5} sx={{ flexShrink: 0 }}>
      <Typography variant="caption">Phone Number</Typography>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        <Typography variant="body2">
          {formatPhoneNumber(phoneNumber) || '—'}
        </Typography>
        {phoneNumber && (
          <Tooltip title={isPhoneCopied ? 'Copied' : 'Copy phone number'}>
            <IconButton
              size="small"
              aria-label="Copy phone number"
              onClick={copyPhoneNumber}
              sx={{ color: 'text.secondary', p: 0.5 }}
            >
              <ContentCopy sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Stack>
  );
};

const PatientIdentity = ({ patient }: PatientIdentityProps) => {
  const khmerName = getKhmerName(patient);
  const englishName = getEnglishName(patient);
  const dateOfBirth = formatDob(patient.date_of_birth);
  const age = calculateAge(patient.date_of_birth);
  const isMale = patient.gender === 'male';
  const gender = isMale ? 'Male' : 'Female';

  return (
    <Grid
      size={{ xs: 12, md: 4 }}
      sx={{
        borderRight: 1,
        borderColor: 'border.translucent',
        bgcolor: 'grey.50',
      }}
    >
      <Stack spacing={1} sx={{ alignItems: 'flex-start', p: 2 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 650 }}>
          {khmerName}
        </Typography>
        {englishName && (
          <Typography variant="body2" color="text.secondary">
            {englishName}
          </Typography>
        )}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Chip
            icon={isMale ? <Male /> : undefined}
            size="small"
            label={gender}
            color={isMale ? 'info' : 'error'}
            variant="outlined"
          />
          <Typography variant="body2" color="text.secondary">
            {dateOfBirth} ({age} yrs)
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
  );
};

const PatientDetails = ({
  patient,
  latestWeight,
  activeAllergies,
}: PatientDetailsProps) => {
  const address = getAddress(patient) || patient.address || '—';
  const allergies = getAllergies(patient, activeAllergies);

  return (
    <Grid size={{ xs: 12, md: 8 }} sx={{ p: 2 }}>
      <Stack spacing={1}>
        <Stack
          direction="row"
          spacing={3}
          sx={{ flexWrap: 'wrap', rowGap: 1.5, columnGap: 3 }}
        >
          <PhoneNumberField phoneNumber={patient.phone_number} />
          <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption">Address</Typography>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <PlaceOutlined sx={{ color: 'text.secondary', fontSize: 18 }} />
              <Typography variant="body2">{address}</Typography>
            </Stack>
          </Stack>
          {latestWeight != null && (
            <Stack spacing={0.5} sx={{ flexShrink: 0 }}>
              <Typography variant="caption">Weight</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                {latestWeight} kg
              </Typography>
            </Stack>
          )}
        </Stack>
        <Alert severity="warning">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            <Box component="span">Allergies:</Box>
            <Box component="span">{allergies}</Box>
          </Box>
        </Alert>
      </Stack>
    </Grid>
  );
};

const PatientInfo = ({
  patient,
  latestWeight,
  activeAllergies = [],
}: Props) => {
  return (
    <Card sx={{ borderRadius: 1 }}>
      <Grid container>
        <PatientIdentity patient={patient} />
        <PatientDetails
          patient={patient}
          latestWeight={latestWeight}
          activeAllergies={activeAllergies}
        />
      </Grid>
    </Card>
  );
};

export default PatientInfo;
