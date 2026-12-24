import { Close, Print } from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  GlobalStyles,
  IconButton,
} from '@mui/material';

import type { IPatient } from '@/interfaces';
import { calculateAge } from '@/utils/helpers';
import { formatVaccinationDate } from '@/utils/format';

import type { CourseDose, VaccineCourse } from './types';

type Props = {
  patient: IPatient;
  course: VaccineCourse;
  onClose: () => void;
};

const PRINT_STYLES = {
  '@media print': {
    'body > :not(.course-card-dialog)': { display: 'none !important' },
    body: { overflow: 'visible !important', padding: '0 !important' },
    '.course-card-dialog': {
      position: 'static !important',
      '& .MuiDialog-container, & .MuiDialog-paper, & .MuiDialogContent-root': {
        display: 'block',
        overflow: 'visible',
        maxHeight: 'none',
        maxWidth: 'none',
        width: 'auto',
        margin: 0,
        padding: 0,
        border: 0,
      },
      '& .MuiBackdrop-root, & .MuiDialogTitle-root, & .MuiDialogActions-root': {
        display: 'none',
      },
      '& article, & article *': { visibility: 'visible' },
      '& article': { margin: '10mm', padding: '5mm', minWidth: 0 },
    },
  },
};

const GENDER_LABELS: Record<string, string> = {
  male: 'ប្រុស',
  female: 'ស្រី',
};

const CARD_COLUMNS = [
  { label: 'ល.រ.', width: 42 },
  { label: 'ថ្ងៃណាត់', width: 100 },
  { label: 'ថ្ងៃចាក់', width: 100 },
  { label: 'ផ្លូវចាក់', width: '15%' },
  { label: 'អ្នកកត់ត្រា', width: '23%' },
  { label: 'ផ្សេងៗ', width: 'auto' },
];

const getAdministeredDate = (dose: CourseDose) => {
  if (dose.administered) {
    return formatVaccinationDate(dose.administered);
  }

  if (dose.status === 'waived') {
    return 'បានលើកលែង';
  }

  if (dose.status === 'closed') {
    return 'បានបិទ';
  }

  return '—';
};

const CourseCard = ({ patient, course, onClose }: Props) => {
  const name =
    [patient.khmer_first_name, patient.khmer_last_name]
      .filter(Boolean)
      .join(' ') ||
    [patient.last_name, patient.first_name].filter(Boolean).join(' ');
  const address = [
    patient.village,
    patient.commune,
    patient.district,
    patient.province,
  ]
    .map((place) => place?.name_in_khmer || place?.name_in_latin)
    .filter(Boolean)
    .join(', ');
  const age = calculateAge(patient.date_of_birth);

  return (
    <Dialog
      open
      onClose={onClose}
      className="course-card-dialog"
      aria-labelledby="course-card-title"
      maxWidth="lg"
      fullWidth
    >
      <GlobalStyles styles={PRINT_STYLES} />
      <DialogTitle
        id="course-card-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 17,
          fontWeight: 600,
        }}
      >
        Show Vaccination Card
        <IconButton onClick={onClose} aria-label="Close" size="small">
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 2 }}>
        <Box
          component="article"
          lang="km"
          sx={{
            border: 1,
            borderColor: 'grey.600',
            minWidth: 540,
            p: 3,
            color: 'text.primary',
            bgcolor: 'background.paper',
            fontFamily: '"Roboto Variable", "Siemreap", sans-serif',
            fontSize: 14,
            lineHeight: 1.8,
            overflowWrap: 'anywhere',
            '& p': { my: 1.5 },
            '& table': {
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
            },
            '& tr': { breakInside: 'avoid' },
            '& th, & td': {
              border: 1,
              borderColor: 'grey.900',
              px: 1,
              py: 0.5,
              textAlign: 'center',
              fontWeight: 400,
            },
            '& th:nth-of-type(-n + 3), & td:nth-of-type(-n + 3)': { px: 0.5 },
            '& td:last-child': { textAlign: 'left', whiteSpace: 'pre-wrap' },
          }}
        >
          <Box
            component="h2"
            sx={{
              textAlign: 'center',
              fontFamily: '"Moul", "Roboto Variable", sans-serif',
              fontWeight: 400,
              fontSize: 17,
              mt: 0,
              mb: 2,
            }}
          >
            កាតចាក់វ៉ាក់សាំង {course.name}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            <span>ឈ្មោះ៖ {name || '—'}</span>
            <span>ភេទ៖ {GENDER_LABELS[patient.gender] ?? '—'}</span>
            <span>អាយុ៖ {Number.isFinite(age) ? `${age} ឆ្នាំ` : '—'}</span>
          </Box>
          <p>អាសយដ្ឋាន៖ {address || patient.address || '—'}</p>
          <p>ប្រភេទវ៉ាក់សាំង៖ {course.name}</p>
          <table>
            <thead>
              <tr>
                {CARD_COLUMNS.map(({ label, width }) => (
                  <th key={label} scope="col" style={{ width }}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {course.doses.map((dose) => (
                <tr key={dose.id}>
                  <td>{dose.number}</td>
                  <td>{dose.scheduled ? formatVaccinationDate(dose.scheduled) : '—'}</td>
                  <td>{getAdministeredDate(dose)}</td>
                  <td>{dose.route || course.route || '—'}</td>
                  <td>{dose.staff}</td>
                  <td>{dose.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Box
            component="footer"
            sx={{ textAlign: 'center', mt: 2, fontSize: 13 }}
          >
            សូមយកកាតនេះមកជាមួយរាល់ពេលមកចាក់វ៉ាក់សាំង។
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="contained"
          startIcon={<Print sx={{ fontSize: 16 }} />}
          onClick={() => window.print()}
        >
          Print
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CourseCard;
