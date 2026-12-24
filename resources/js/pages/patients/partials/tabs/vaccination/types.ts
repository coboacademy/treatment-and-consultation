export type VaccineOption = {
  id: number;
  name: string;
  dates: string[];
};

export type ScheduleType = 'standard' | 'custom';

export type CourseDose = {
  id: number;
  number: number;
  scheduled: string;
  administered: string | null;
  status: 'administered' | 'scheduled' | 'upcoming' | 'waived' | 'closed';
  note: string | null;
  staff: string | null;
};

export type VaccineCourse = {
  schedule_type: ScheduleType;
  id: number;
  name: string;
  route: string | null;
  status: 'progress' | 'completed' | 'closed' | 'ended';
  doses: CourseDose[];
};

export type DoseAction = 'record' | 'waive';

export type CourseFormData = {
  vaccine_id: number | '';
  route: string;
  dates: { date: string }[];
};

export type DoseFormData = {
  administered: string;
  note: string;
};

export const COURSE_RELOAD_PROPS = [
  'vaccineCourses',
  'vaccineOptions',
  'medicalHistory',
  'errors',
  'flash',
];
