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

export type CourseAction =
  | { kind: 'add' }
  | {
      kind: 'record' | 'waive' | 'close';
      course: VaccineCourse;
      dose: CourseDose;
    };
