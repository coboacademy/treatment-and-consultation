import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Add, VaccinesOutlined } from '@mui/icons-material';
import { Button, Stack, Typography } from '@mui/material';

import type { IMedicationRoute, IPatient } from '@/interfaces';
import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { usePermissions } from '@/hooks/use-permissions';

import CourseCard from './course-card';
import CourseDialog from './course-dialog';
import CourseSection from './course-section';
import DoseDialog from './partials/dose-dialog';
import {
  COURSE_RELOAD_PROPS,
  type CourseDose,
  type DoseAction,
  type VaccineCourse,
  type VaccineOption,
} from './types';

type Props = {
  patient: IPatient;
};

type PageProps = {
  vaccineCourses: VaccineCourse[];
  vaccineOptions: VaccineOption[];
  medicationRoutes: Pick<IMedicationRoute, 'id' | 'name'>[];
};

const DOSE_DIALOG_TITLES: Record<DoseAction, string> = {
  record: 'Administered Dose',
  edit: 'Edit Administered Dose',
  waive: 'Waive this dose?',
};

const VaccinationTab = ({ patient }: Props) => {
  const { vaccineCourses, vaccineOptions, medicationRoutes } =
    usePage<PageProps>().props;
  const { can } = usePermissions();
  const { openModal, openAlert } = useModal();
  const { toast } = useToast();
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [cardCourse, setCardCourse] = useState<VaccineCourse | null>(null);

  const openDoseDialog = (
    course: VaccineCourse,
    action: DoseAction,
    dose: CourseDose,
  ) => {
    openModal({
      title:
        action === 'edit' && dose.status === 'waived'
          ? 'Edit Waived Dose'
          : DOSE_DIALOG_TITLES[action],
      content: (
        <DoseDialog
          patientId={patient.id}
          course={course}
          dose={dose}
          action={action}
          routes={medicationRoutes}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleCloseCourse = (course: VaccineCourse, dose: CourseDose) => {
    openAlert({
      message: `Close the ${course.name} schedule?`,
      description:
        'This will close all remaining appointments and keep the recorded doses. You cannot reopen this schedule.',
      variant: 'danger',
      confirmLabel: 'Close schedule',
      onConfirm: () =>
        router.patch(
          route('patients.vaccine-courses.update', [patient.id, course.id]),
          { action: 'close', dose: dose.id, administered: '', note: '' },
          {
            preserveScroll: true,
            preserveState: true,
            only: COURSE_RELOAD_PROPS,
            onError: (errors: Record<string, string>) =>
              toast('Unable to close this schedule', {
                variant: 'error',
                description: Object.values(errors)[0],
              }),
          },
        ),
    });
  };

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
            onClick={() => setIsAddingCourse(true)}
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
          canCorrect={can('correct_vaccination')}
          onDoseAction={(action, dose) =>
            openDoseDialog(course, action, dose)
          }
          onClose={(dose) => handleCloseCourse(course, dose)}
          onShowCard={() => setCardCourse(course)}
        />
      ))}

      {isAddingCourse && (
        <CourseDialog
          patientId={patient.id}
          vaccines={vaccineOptions}
          onClose={() => setIsAddingCourse(false)}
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
