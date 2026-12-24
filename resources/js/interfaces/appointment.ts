import type { IPatient } from './patient';

export type AppointmentStatus =
  | 'scheduled'
  | 'arrived'
  | 'cancelled'
  | 'no_show';

export interface IDoctor {
  id: number;
  name: string;
}

export interface IAppointment {
  id: number;
  patient: Pick<
    IPatient,
    'id' | 'khmer_first_name' | 'khmer_last_name'
  > & { phone_number: string | null };
  doctor: IDoctor | null;
  visit_id: number | null;
  appointment_date: string;
  appointment_time: string | null;
  type: string;
  status: AppointmentStatus;
  notes: string | null;
  cancel_reason: string | null;
  has_vaccines_due: boolean;
  vaccines_due: string[];
  created_by: string | null;
  created_at: string;
}

export interface IPatientAppointments {
  appointments: IAppointment[];
  doctors: IDoctor[];
  today: string;
}

export interface IAppointmentFormData {
  patient_id: number | null;
  doctor_id: number | null;
  appointment_date: string;
  appointment_time: string;
  type: string;
  notes: string;
}
