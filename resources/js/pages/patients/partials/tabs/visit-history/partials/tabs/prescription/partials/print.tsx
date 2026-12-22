import {
  Box,
  Button,
  Table,
  TableContainer,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Typography,
} from '@mui/material';
import { Print as Printer, Close as X } from '@mui/icons-material';
import { IPatient } from '@/interfaces/IPatient';
import PatientField from '@/pages/patients/partials/tabs/visit-history/partials/tabs/prescription/partials/PatientField';
import NoPrint from '@/components/print/noPrint';
import { calculateAge, formatDob } from '@/utils/date';
import { formatPhoneNumber } from '@/utils/phone';
import { IPrescription } from '@/interfaces/IPrescription';
type Props = {
  onClose: () => void;
  patient: IPatient;
  prescription: IPrescription;
  diagnoses: string[];
  instructionOptions: {
    label: string;
    value: number;
  }[];
};
const Print = ({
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
            color="secondary"
            startIcon={<Printer sx={{ fontSize: 16 }} />}
            onClick={() => window.print()}
          >
            Print Again
          </Button>
          <Button
            onClick={onClose}
            startIcon={<X sx={{ fontSize: 16 }} />}
            variant="contained"
            color="error"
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
          <Typography
            sx={{
              fontFamily: 'Moul',
              color: 'info.main',
              textAlign: 'center',
              letterSpacing: 1,
              fontSize: '1.2rem',
            }}
          >
            ព្រះរាជាណាចក្រកម្ពុជា
          </Typography>
          <Typography
            sx={{
              fontFamily: 'Moul',
              color: 'info.main',
              textAlign: 'center',
              letterSpacing: 1,
              mt: 0.5,
              fontSize: '1rem',
            }}
          >
            ជាតិ សាសនា ព្រះមហាក្សត្រ
          </Typography>
        </Box>

        <div className="patient-info" style={{ marginTop: '1rem' }}>
          <PatientField
            label="Khmer Name"
            value={`${patient.khmer_first_name} ${patient.khmer_last_name}`}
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
            value={patient.blood_group ?? ''}
          />
          <PatientField
            label="Date"
            value={formatDob(
              prescription?.created_at ?? new Date().toISOString(),
            )}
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
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      <Box component="span">
                        {instructionOptions.find(
                          (option) =>
                            option.value === item.medicine_instruction_id,
                        )?.label}
                      </Box>
                      {item.morning && (
                        <Box component="span">
                          {`Morning ${item.morning} ${item.unit?.name}`}
                        </Box>
                      )}
                      {item.afternoon && (
                        <Box component="span">
                          {`Afternoon ${item.afternoon} ${item.unit?.name}`}
                        </Box>
                      )}
                      {item.evening && (
                        <Box component="span">
                          {`Evening ${item.evening} ${item.unit?.name}`}
                        </Box>
                      )}
                      {item.night && (
                        <Box component="span">
                          {`Night ${item.night} ${item.unit?.name}`}
                        </Box>
                      )}
                      {item.notes && <Box component="span">{item.notes}</Box>}
                    </Box>
                  </TableCell>
                  <TableCell align="center">12</TableCell>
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
export default Print;
