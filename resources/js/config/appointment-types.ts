import type { IOption } from '@/interfaces';

export const APPOINTMENT_TYPES: IOption<string>[] = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'checkup', label: 'Checkup' },
  { value: 'other', label: 'Other' },
];

export const getAppointmentTypeLabel = (type: string) =>
  APPOINTMENT_TYPES.find(({ value }) => value === type)?.label ?? type;
