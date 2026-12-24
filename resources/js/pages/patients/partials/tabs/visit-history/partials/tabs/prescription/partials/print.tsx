import { Close, Print } from '@mui/icons-material';
import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';

import NoPrint from '@/components/common/no-print';
import type { IOption, IPatient, IPrescription } from '@/interfaces';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { calculateAge, getKhmerName } from '@/utils/helpers';

import PatientField from './patient-field';
import PrescriptionHeading from './prescription-heading';
import PrescriptionUsage from './prescription-usage';

type Props = {
  onClose: () => void;
  patient: IPatient;
  prescription: IPrescription;
  diagnoses: string[];
  instructionOptions: IOption<number>[];
};

const PrescriptionPrint = ({
  onClose,
  patient,
  prescription,
  diagnoses,
  instructionOptions,
}: Props) => {
  return (
    <Box className="prescription-printable">
      <Box>
        <NoPrint
          sx={{
            display: 'flex',
            gap: 1,
            pb: 1,
            mb: 1,
            borderBottom: 1,
            justifyContent: 'space-between',
          }}
        >
          <Button
            variant="contained"
            startIcon={<Print sx={{ fontSize: 16 }} />}
            onClick={() => window.print()}
          >
            Print Again
          </Button>
          <Button
            onClick={onClose}
            startIcon={<Close sx={{ fontSize: 16 }} />}
            variant="outlined"
            color="secondary"
          >
            Close
          </Button>
        </NoPrint>

        <Box sx={{ position: 'relative' }}>
          <Box
            component="img"
            src="/storage/logo-standalone-no-bg.png"
            alt="logo"
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: 80,
              height: 80,
              objectFit: 'contain',
            }}
          />
          <PrescriptionHeading titleSize="1.2rem" />
        </Box>

        <div className="patient-info" style={{ marginTop: '1rem' }}>
          <PatientField
            label="Khmer Name"
            value={getKhmerName(patient)}
          />
          <PatientField
            label="Full Name"
            value={`${patient.first_name} ${patient.last_name}`}
          />
          <PatientField
            label="Age"
            value={`${calculateAge(patient.date_of_birth)} years old`}
          />
          <PatientField
            label="Gender"
            value={patient.gender === 'male' ? 'Male' : 'Female'}
          />
          <PatientField
            label="Phone"
            value={formatPhoneNumber(patient.phone_number)}
          />
          <PatientField
            label="Blood Group"
            value={patient.blood_group}
          />
          <PatientField
            label="Date"
            value={formatDob(prescription.created_at)}
          />
          <PatientField label="Diagnosis" value={diagnoses.join(', ')} />
        </div>

        <TableContainer sx={{ mt: 1 }}>
          <Table
            className="prescription-table"
            sx={{
              borderCollapse: 'collapse',
              '& .MuiTableCell-root': {
                border: 1,
                borderColor: 'divider',
                py: 0.5,
                px: 1,
              },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell width="5%" align="center">
                  No.
                </TableCell>
                <TableCell width="30%">Medicine Name</TableCell>
                <TableCell width="10%">Quantity</TableCell>
                <TableCell width="40%">Usage</TableCell>
                <TableCell width="10%" align="center">
                  Days
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {prescription.items.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell align="center">{index + 1}</TableCell>
                  <TableCell>{item.medicine?.name}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>
                    <PrescriptionUsage
                      doses={item}
                      unitName={item.unit?.name}
                      instruction={
                        instructionOptions.find(
                          ({ value }) => value === item.medicine_instruction_id,
                        )?.label
                      }
                      notes={item.notes}
                    />
                  </TableCell>
                  <TableCell align="center">{item.number_of_day}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box sx={{ height: '150px' }}>
        <p style={{ textAlign: 'end' }}>Treating Physician</p>
      </Box>
    </Box>
  );
};

export default PrescriptionPrint;
