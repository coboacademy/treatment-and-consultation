export interface ICharge {
  id: number;
  visit_id: number | null;
  source:
    | 'consultation'
    | 'medicine_dispensing'
    | 'para_clinic_request'
    | 'vaccine_course_dose';
  description: string;
  amount: number | null;
  date: string;
}

export interface IPatientBilling {
  not_invoiced_total: number;
  charges: ICharge[];
}
