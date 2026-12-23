import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { Add, VaccinesOutlined } from '@mui/icons-material';
import { Button, Stack, Typography } from '@mui/material';

import type { IPatient } from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';

import type { CourseAction, VaccineCourse, VaccineOption } from './types';
import CourseCard from './course-card';
import CourseDialog from './course-dialog';
import CourseSection from './course-section';

type Props = {
  patient: IPatient;
};

type PageProps = {
  vaccineCourses: VaccineCourse[];
  vaccineOptions: VaccineOption[];
};

const VaccinationTab = ({ patient }: Props) => {
  const { vaccineCourses, vaccineOptions } = usePage<PageProps>().props;
  const { can } = usePermissions();
  const [action, setAction] = useState<CourseAction | null>(null);
  const [cardCourse, setCardCourse] = useState<VaccineCourse | null>(null);

  return (
    <Stack sx={{ p: 2, gap: 2, bgcolor: 'background.paper' }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="h6" component="h2">
          Vaccination Management
        </Typography>
        {can('create_vaccination') && (
          <Button
            variant="contained"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={() => setAction({ kind: 'add' })}
          >
            Add Vaccine
          </Button>
        )}
      </Stack>

      {vaccineCourses.length === 0 && (
        <Stack
          sx={{
            alignItems: 'center',
            py: 8,
            gap: 1,
            color: 'text.secondary',
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
          }}
        >
          <VaccinesOutlined color="primary" fontSize="large" />
          <Typography variant="body2">No vaccine schedules yet</Typography>
        </Stack>
      )}

      {vaccineCourses.map((course, index) => (
        <CourseSection
          key={course.id}
          course={course}
          position={index + 1}
          canUpdate={can('update_vaccination')}
          onAction={setAction}
          onShowCard={() => setCardCourse(course)}
        />
      ))}

      {action && (
        <CourseDialog
          patientId={patient.id}
          vaccines={vaccineOptions}
          action={action}
          onClose={() => setAction(null)}
        />
      )}
      {cardCourse && (
        <CourseCard
          patient={patient}
          course={cardCourse}
          onClose={() => setCardCourse(null)}
        />
      )}
    </Stack>
  );
};

export default VaccinationTab;
