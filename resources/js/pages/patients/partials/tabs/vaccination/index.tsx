import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import {
  Add,
  Close,
  DescriptionOutlined,
  VaccinesOutlined,
} from '@mui/icons-material';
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
import type { IPatient } from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  CourseAction,
  CourseDose,
  VaccineCourse,
  VaccineOption,
} from './types';
import CourseCard from './course-card';
import CourseDialog from './course-dialog';
type Props = {
  patient: IPatient;
};
const colors = {
  progress: ['#214fbc', '#edf4ff'],
  scheduled: ['#214fbc', '#edf4ff'],
  completed: ['#166534', '#eaf9f0'],
  administered: ['#166534', '#eaf9f0'],
  waived: ['#91450f', '#fff2df'],
  ended: ['#91450f', '#fff2df'],
  closed: ['#536174', '#edf0f4'],
  upcoming: ['#536174', '#edf0f4'],
};
const statusLabels: Record<VaccineCourse['status'] | CourseDose['status'], string> = {
  progress: 'In Progress',
  scheduled: 'Scheduled',
  completed: 'Completed',
  administered: 'Administered',
  waived: 'Waived',
  ended: 'Ended with waived doses',
  closed: 'Closed',
  upcoming: 'Upcoming',
};
const VaccinationTab = ({ patient }: Props) => {
  const { vaccineCourses, vaccineOptions } = usePage<{
    vaccineCourses: VaccineCourse[];
    vaccineOptions: VaccineOption[];
  }>().props;
  const { can } = usePermissions();
  const canUpdate = can('update_vaccination');
  const [action, setAction] = useState<CourseAction | null>(null);
  const [card, setCard] = useState<VaccineCourse | null>(null);
  const badge = (status: VaccineCourse['status'] | CourseDose['status']) => {
    const [color, bgcolor] = colors[status];
    return (
      <Box
        component="span"
        sx={{
          color,
          bgcolor,
          px: 1,
          py: 0.375,
          borderRadius: 8,
          fontSize: 12,
          fontWeight: 500,
          whiteSpace: 'nowrap',
        }}
      >
        {statusLabels[status]}
      </Box>
    );
  };
  return (
    <Stack
      sx={{
        p: 2,
        gap: 2,
        bgcolor: 'white',
        '& .MuiButton-root': {
          textTransform: 'none',
          minWidth: 0,
          px: 1.5,
          fontSize: 13,
          boxShadow: 'none',
          whiteSpace: 'nowrap',
        },
        '& .MuiButton-contained.MuiButton-colorPrimary': {
          bgcolor: '#006963',
          '&:hover': { bgcolor: '#005650' },
        },
        '& .MuiButton-outlined': {
          color: '#475569',
          borderColor: '#cbd5e1',
          bgcolor: 'white',
          '&:hover': { bgcolor: '#f1f5f9' },
        },
      }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography
          component="h2"
          sx={{ fontSize: 20, fontWeight: 600, color: '#1e293b' }}
        >
          Vaccination Management
        </Typography>
        {can('create_vaccination') && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setAction({ kind: 'add' })}
          >
            Add Vaccine
          </Button>
        )}
      </Stack>
      {!vaccineCourses.length && (
        <Stack
          sx={{
            alignItems: 'center',
            py: 8,
            gap: 1,
            color: 'text.secondary',
            border: '1px solid #d7dee7',
            borderRadius: 1,
          }}
        >
          <VaccinesOutlined sx={{ fontSize: 32, color: '#006963' }} />
          <Typography variant="body2">No vaccine schedules yet</Typography>
        </Stack>
      )}
      {vaccineCourses.map((course, index) => {
        const next = course.doses.find((dose) => dose.status === 'scheduled');
        return (
          <Box
            key={course.id}
            component="section"
            sx={{
              border: '1px solid #d7dee7',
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
                bgcolor: '#f8fafb',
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
                  component="h3"
                  id={`course-${course.id}`}
                  sx={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: '#1e293b',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {index + 1}. {course.name}
                </Typography>
                {badge(course.status)}
                <Typography
                  component="span"
                  sx={{ fontSize: 12, color: 'text.secondary' }}
                >
                  {course.schedule_type === 'standard' ? 'Standard' : 'Custom'}
                </Typography>
              </Stack>
              <Stack direction="row" sx={{ gap: 1 }}>
                {canUpdate && next && (
                  <Button
                    startIcon={<Close />}
                    variant="contained"
                    color="error"
                    size="small"
                    onClick={() =>
                      setAction({ kind: 'close', course, dose: next })
                    }
                  >
                    Close
                  </Button>
                )}
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<DescriptionOutlined />}
                  onClick={() => setCard(course)}
                >
                  Show Card
                </Button>
              </Stack>
            </Stack>
            <TableContainer>
              <Table
                size="small"
                aria-labelledby={`course-${course.id}`}
                sx={{
                  minWidth: 810,
                  '& .MuiTableCell-root': {
                    px: 1.5,
                    py: 1.25,
                    fontSize: 13,
                    color: '#334155',
                    borderColor: '#e3e8ef',
                  },
                  '& .MuiTableCell-head': {
                    bgcolor: '#f1f3f6',
                    borderTop: '1px solid #d7dee7',
                    fontSize: 11.5,
                    color: '#526175',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                    py: 0.75,
                  },
                  '& tbody tr:last-child td': { borderBottom: 0 },
                }}
              >
                <TableHead>
                  <TableRow>
                    {[
                      'Dose number',
                      'Scheduled date',
                      'Administered date',
                      'Status',
                      'Note',
                      'Action',
                    ].map((label) => (
                      <TableCell key={label}>{label}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {course.doses.map((dose) => (
                    <TableRow key={dose.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                        {`Dose ${dose.number}`}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {dose.scheduled}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {dose.administered ?? '–'}
                      </TableCell>
                      <TableCell>{badge(dose.status)}</TableCell>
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
                      <TableCell>
                        {dose.status === 'administered' && (
                          <Box component="span" sx={{ color: '#64748b' }}>
                            Recorded
                          </Box>
                        )}
                        {canUpdate && dose.status === 'scheduled' && (
                          <Stack direction="row" sx={{ gap: 1 }}>
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() =>
                                setAction({ kind: 'record', course, dose })
                              }
                            >
                              Record Dose
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() =>
                                setAction({ kind: 'waive', course, dose })
                              }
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
      })}
      {action && (
        <CourseDialog
          patientId={patient.id}
          vaccines={vaccineOptions}
          action={action}
          onClose={() => setAction(null)}
        />
      )}
      {card && (
        <CourseCard
          patient={patient}
          course={card}
          onClose={() => setCard(null)}
        />
      )}
    </Stack>
  );
};
export default VaccinationTab;
