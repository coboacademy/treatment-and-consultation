import type { ReactNode } from 'react';
import { Box } from '@mui/material';

import clinicLogo from '@/assets/logo-standalone-no-bg.png';
import type { IPatient } from '@/interfaces';
import ClinicHeading from '@/pages/patients/partials/clinic-heading';
import PatientField from '@/pages/patients/partials/patient-field';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { calculateAge, getKhmerName } from '@/utils/helpers';

type Props = {
  patient: IPatient;
  prescribedAt?: string;
  diagnoses: string[];
  toolbar: ReactNode;
};

const PrescriptionHeader = ({
  patient,
  prescribedAt,
  diagnoses,
  toolbar,
}: Props) => {
  const patientDetails = [
    { label: 'Khmer Name', value: getKhmerName(patient) },
    { label: 'Gender', value: patient.gender },
    { label: 'Age', value: `${calculateAge(patient.date_of_birth)} years old` },
    { label: 'Name', value: `${patient.last_name} ${patient.first_name}` },
    { label: 'Phone', value: formatPhoneNumber(patient.phone_number) },
    { label: 'Blood Group', value: patient.blood_group },
    { label: 'National ID', value: patient.national_id },
    { label: 'Date', value: formatDob(prescribedAt ?? new Date()) },
    { label: 'Diagnosis', value: diagnoses.join(', ') },
  ];

  return (
    <Box>
      <ClinicHeading titleSize="1.3rem" />
      <Box
        component="img"
        src={clinicLogo}
        alt="logo"
        sx={{
          position: 'absolute',
          top: 32,
          left: 32,
          width: 80,
          height: 80,
          borderRadius: '50%',
          objectFit: 'contain',
        }}
      />
      <Box sx={{ position: 'absolute', top: '1rem', right: '1rem' }}>
        {toolbar}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        {patientDetails.map(({ label, value }) => (
          <PatientField
            key={label}
            label={label}
            value={value}
            fontSize="14px"
          />
        ))}
      </Box>
    </Box>
  );
};

export default PrescriptionHeader;
