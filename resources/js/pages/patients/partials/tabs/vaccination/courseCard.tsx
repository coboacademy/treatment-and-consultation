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
import { useTranslation } from 'react-i18next';
import { type IPatient } from '@/interfaces/IPatient';
import { calculateAge, formatDate } from '@/utils/date';
import type { CourseDose, VaccineCourse } from './types';

type Props = {
  patient: IPatient;
  course: VaccineCourse;
  onClose: () => void;
};

// The app's prescription print rules hide all body descendants by default.
const printStyles = {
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

const doseDate = (dose: CourseDose) => {
  if (dose.administered) return `បានចាក់ ${formatDate(dose.administered)}`;
  if (dose.status === 'waived') return 'បានលើកលែង';
  if (dose.status === 'closed') return 'បានបិទ';
  return dose.scheduled ? `ណាត់ ${formatDate(dose.scheduled)}` : '—';
};

const CourseCard = ({ patient, course, onClose }: Props) => {
  const { t } = useTranslation();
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
  const gender =
    patient.gender === 'male'
      ? 'ប្រុស'
      : patient.gender === 'female'
        ? 'ស្រី'
        : '—';
  const age = calculateAge(patient.date_of_birth);

  return (
    <Dialog
      open
      onClose={onClose}
      className="course-card-dialog"
      aria-labelledby="course-card-title"
      maxWidth="md"
      fullWidth
    >
      <GlobalStyles styles={printStyles} />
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
        {t('vaccineCourses.cardTitle')}
        <IconButton
          onClick={onClose}
          aria-label={t('common.close')}
          size="small"
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 2 }}>
        <Box
          component="article"
          lang="km"
          sx={{
            border: '1px solid #888',
            minWidth: 540,
            p: 3,
            color: '#111',
            bgcolor: '#fff',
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
              border: '1px solid #222',
              px: 1,
              py: 0.5,
              textAlign: 'center',
              fontWeight: 400,
            },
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
            <span>ភេទ៖ {gender}</span>
            <span>អាយុ៖ {Number.isFinite(age) ? `${age} ឆ្នាំ` : '—'}</span>
          </Box>
          <p>អាសយដ្ឋាន៖ {address || patient.address || '—'}</p>
          <p>ប្រភេទវ៉ាក់សាំង៖ {course.name}</p>
          <table>
            <thead>
              <tr>
                <th scope="col" style={{ width: '9%' }}>
                  ល.រ.
                </th>
                <th scope="col" style={{ width: '25%' }}>
                  កាលបរិច្ឆេទ
                </th>
                <th scope="col" style={{ width: '15%' }}>
                  ផ្លូវចាក់
                </th>
                <th scope="col" style={{ width: '23%' }}>
                  អ្នកកត់ត្រា
                </th>
                <th scope="col">ផ្សេងៗ</th>
              </tr>
            </thead>
            <tbody>
              {course.doses.map((dose) => (
                <tr key={dose.id}>
                  <td>{dose.number}</td>
                  <td>{doseDate(dose)}</td>
                  <td>{course.route || '—'}</td>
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
      <DialogActions sx={{ px: 2, py: 1.5 }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button
          variant="contained"
          disableElevation
          sx={{ bgcolor: '#006963', '&:hover': { bgcolor: '#005650' } }}
          startIcon={<Print />}
          onClick={() => window.print()}
        >
          {t('vaccineCourses.print')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CourseCard;
