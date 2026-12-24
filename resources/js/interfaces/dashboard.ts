import type { IAppointment } from './appointment';
import type { IMedicine } from './medicine';
import type { IPatient } from './patient';
import type { IVisit } from './visit';

export type IDashboardPatient = Pick<
  IPatient,
  'id' | 'khmer_first_name' | 'khmer_last_name' | 'first_name' | 'last_name'
>;

export interface IDashboardAppointment
  extends Pick<IAppointment, 'id' | 'appointment_time' | 'type' | 'status'> {
  patient: IDashboardPatient;
}

export interface IDashboardVisit
  extends Pick<IVisit, 'id' | 'type' | 'created_at'> {
  days_open: number;
  patient: IDashboardPatient;
}

export interface IDashboardDose {
  id: number;
  visit_id: number;
  medicine: string | null;
  dosage: number;
  unit: string;
  scheduled_at: string;
  is_overdue: boolean;
  patient: IDashboardPatient;
}

export interface IDashboardVaccinationAlert {
  patient: IDashboardPatient;
  vaccine_name: string;
  dose_number: number;
  doses_completed: number;
  total_doses: number;
  due_date: string;
  is_overdue: boolean;
}

export interface IDashboardInvoice {
  id: number;
  number: string;
  date: string;
  status: string;
  balance: number;
  patient: IDashboardPatient;
}

export interface IDashboardVisitDay {
  date: string;
  opd: number;
  ipd: number;
}

export interface IDashboardPaymentWeek {
  week_start: string;
  total: number;
}

export type IDashboardStockWarning = Pick<
  IMedicine,
  'id' | 'label' | 'stock_quantity' | 'unit'
> &
  Required<Pick<IMedicine, 'stock_warnings'>>;
