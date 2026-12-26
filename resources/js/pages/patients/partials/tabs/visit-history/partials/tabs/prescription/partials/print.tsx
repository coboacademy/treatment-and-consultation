import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';

import type { IOption, IPatient, IPrescription } from '@/interfaces';
import PatientField from '@/pages/patients/partials/patient-field';
import PrintHeading from '@/pages/patients/partials/print-heading';
import PrintToolbar from '@/pages/patients/partials/print-toolbar';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { calculateAge, getKhmerName } from '@/utils/helpers';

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
        <PrintToolbar onClose={onClose} />
        <PrintHeading />

        <div className="patient-info" style={{ marginTop: '1rem' }}>
          <PatientField
            label="ឈ្មោះជាភាសាខ្មែរ"
            value={getKhmerName(patient)}
          />
          <PatientField
            label="ឈ្មោះពេញ"
            value={`${patient.first_name} ${patient.last_name}`}
          />
          <PatientField
            label="អាយុ"
            value={`${calculateAge(patient.date_of_birth)} years old`}
          />
          <PatientField
            label="ភេទ"
            value={patient.gender === 'male' ? 'Male' : 'Female'}
          />
          <PatientField
            label="លេខទូរស័ព្ទ"
            value={formatPhoneNumber(patient.phone_number)}
          />
          <PatientField label="ក្រុមឈាម" value={patient.blood_group} />
          <PatientField
            label="កាលបរិច្ឆេទ"
            value={formatDob(prescription.created_at)}
          />
          <PatientField label="រោគវិនិច្ឆ័យ" value={diagnoses.join(', ')} />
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
                  ល.រ
                </TableCell>
                <TableCell width="30%">ឈ្មោះថ្នាំ</TableCell>
                <TableCell width="10%">បរិមាណ</TableCell>
                <TableCell width="40%">របៀបប្រើប្រាស់</TableCell>
                <TableCell width="10%" align="center">
                  ចំនួនថ្ងៃ
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {prescription.items.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell align="center">{index + 1}</TableCell>
                  <TableCell>{item.medicine?.name}</TableCell>
                  <TableCell>
                    {item.quantity} {item.unit?.name}
                  </TableCell>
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
