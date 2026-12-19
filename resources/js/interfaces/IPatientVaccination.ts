export interface IPatientVaccination {
  id: number;
  series_id: number | null;
  visit_id: number | null;
  vaccine_lot_id: number | null;
  screening_id: number | null;
  vaccine: { id: number; name: string } | null;
  lot?: { id: number; lot_number: string; expiry_date: string } | null;
  dose_number: number;
  source: 'clinic' | 'external';
  source_facility: string | null;
  fee: number;
  covered_by_package: boolean;
  administered_date: string;
  notes: string | null;
  administered_by: string | null;
  created_at: string;
}

export interface IPatientVaccinationFormData {
  vaccine_id: number | null;
  visit_id?: number | null;
  dose_number: number | null;
  administered_date: string;
  source?: 'clinic' | 'external';
  source_facility?: string;
  notes: string;
}

export interface IVaccineOption {
  id: number;
  name: string;
  eligible: boolean;
  doses_completed: number;
  total_doses: number;
  next_dose_number: number | null;
  next_dose_due_date: string | null;
}

export interface IVaccineCardItem {
  vaccine: { id: number; name: string };
  eligible: boolean;
  doses_completed: number;
  total_doses: number;
  next_dose_number: number | null;
  next_dose_due_date: string | null;
}

export interface IVaccinationAlert {
  vaccine: { id: number; name: string };
  doses_completed: number;
  total_doses: number;
  next_dose_number: number;
  next_dose_due_date: string;
}

export interface IDashboardVaccinationAlert {
  patient: {
    id: number;
    khmer_first_name: string;
    khmer_last_name: string;
    first_name: string | null;
    last_name: string | null;
  };
  vaccine_name: string;
  dose_number: number;
  doses_completed: number;
  total_doses: number;
  due_date: string;
  is_overdue: boolean;
}
