import { Close, DescriptionOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import { VACCINATION_STATUS } from '@/config/status-badges';

import type { CourseDose, DoseAction, VaccineCourse } from './types';

type Props = {
  course: VaccineCourse;
  position: number;
  canUpdate: boolean;
  canCorrect: boolean;
  onDoseAction: (action: DoseAction, dose: CourseDose) => void;
  onClose: (dose: CourseDose) => void;
  onShowCard: () => void;
};

const DOSE_COLUMNS = [
  'Dose number',
  'Scheduled date',
  'Administered date',
  'Status',
  'Note',
  'Action',
];

const renderStatus = (
  status: VaccineCourse['status'] | CourseDose['status'],
) => {
  const { label, sx } = VACCINATION_STATUS[status];

  return (
    <Box
      component="span"
      sx={{
        ...sx,
        px: 1,
        py: 0.375,
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 500,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </Box>
  );
};

const CourseSection = ({
  course,
  position,
  canUpdate,
  canCorrect,
  onDoseAction,
  onClose,
  onShowCard,
}: Props) => {
  const headingId = `course-${course.id}`;
  const nextDose = course.doses.find((dose) => dose.status === 'scheduled');

  return (
    <Box
      component="section"
      aria-labelledby={headingId}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          p: 1.5,
          bgcolor: 'grey.50',
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            gap: 1.5,
            flexWrap: 'wrap',
            minWidth: 0,
          }}
        >
          <Typography
            id={headingId}
            variant="h6"
            component="h3"
            sx={{ overflowWrap: 'anywhere' }}
          >
            {position}. {course.name}
          </Typography>
          {renderStatus(course.status)}
          <Typography
            variant="caption"
            component="span"
            sx={{ color: 'text.secondary' }}
          >
            {course.schedule_type === 'standard' ? 'Standard' : 'Custom'}
          </Typography>
        </Stack>
        <Stack direction="row" sx={{ gap: 1 }}>
          {canUpdate && nextDose && (
            <Button
              variant="contained"
              color="error"
              size="small"
              startIcon={<Close sx={{ fontSize: 16 }} />}
              onClick={() => onClose(nextDose)}
            >
              Close
            </Button>
          )}
          <Button
            variant="outlined"
            color="secondary"
            size="small"
            startIcon={<DescriptionOutlined sx={{ fontSize: 16 }} />}
            onClick={onShowCard}
          >
            Show Card
          </Button>
        </Stack>
      </Stack>

      <TableContainer>
        <Table
          aria-labelledby={headingId}
          sx={{
            minWidth: 810,
            '& tbody tr:last-child td': { borderBottom: 0 },
          }}
        >
          <TableHead sx={{ bgcolor: 'grey.100' }}>
            <TableRow>
              {DOSE_COLUMNS.map((label) => (
                <TableCell key={label} sx={{ whiteSpace: 'nowrap' }}>
                  {label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {course.doses.map((dose) => (
              <TableRow key={dose.id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                  Dose {dose.number}
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {dose.scheduled}
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {dose.administered ?? '–'}
                  {dose.corrected_at && (
                    <Typography
                      variant="caption"
                      sx={{ display: 'block', color: 'text.secondary' }}
                    >
                      {`Edited by ${dose.corrected_by ?? '—'}, ${dose.corrected_at}`}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>{renderStatus(dose.status)}</TableCell>
                <TableCell
                  sx={{
                    width: '35%',
                    minWidth: 120,
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {dose.note}
                </TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>
                  {dose.status === 'administered' &&
                    (canCorrect ? (
                      <Button
                        variant="outlined"
                        size="small"
                        aria-label={`Edit dose ${dose.number} of ${course.name}`}
                        onClick={() => onDoseAction('edit', dose)}
                      >
                        Edit
                      </Button>
                    ) : (
                      'Recorded'
                    ))}
                  {canUpdate && dose.status === 'scheduled' && (
                    <Stack direction="row" sx={{ gap: 1 }}>
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => onDoseAction('record', dose)}
                      >
                        Record Dose
                      </Button>
                      <Button
                        variant="outlined"
                        color="secondary"
                        size="small"
                        onClick={() => onDoseAction('waive', dose)}
                      >
                        Waive
                      </Button>
                    </Stack>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default CourseSection;
