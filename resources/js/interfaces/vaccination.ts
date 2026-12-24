export type VaccinationDoseStatus =
  | 'no_history'
  | 'due'
  | 'too_early'
  | 'complete'
  | 'not_eligible'
  | 'interrupted'
  | 'invalid';

export type VaccinationSeriesStatus =
  | 'active'
  | 'completed'
  | 'interrupted'
  | 'invalid';

export interface IVaccinationStatus {
  series_id: number | null;
  series_status: VaccinationSeriesStatus | null;
  status: VaccinationDoseStatus;
  eligible: boolean;
  doses_completed: number;
  total_doses: number;
  next_dose_number: number | null;
  next_dose_due_date: string | null;
  age_days: number;
  age_rule_id: number | null;
}

export interface IVaccineLot {
  id: number;
  vaccine?: { id: number; name: string } | null;
  lot_number: string;
  expiry_date: string;
  received_quantity: number;
  used_quantity: number;
  remaining_quantity: number;
  unit_cost: number | null;
  received_at: string | null;
  is_active: boolean;
  notes: string | null;
}

export interface IVaccineLotFormData {
  vaccine_id: number | null;
  lot_number: string;
  expiry_date: string;
  received_quantity: number | null;
  unit_cost: number | null;
  received_at: string;
  is_active: boolean;
  notes: string;
}

export interface IVaccinationSeries {
  id: number;
  patient_id: number;
  vaccine_id: number;
  vaccine?: { id: number; name: string } | null;
  status: VaccinationSeriesStatus;
  protocol_note: string | null;
  started_at: string | null;
  closed_at: string | null;
  created_at: string;
}

export interface IVaccinationScreening {
  id: number;
  patient_id: number;
  visit_id: number | null;
  vaccine_id: number;
  vaccine?: { id: number; name: string } | null;
  responses: Record<string, string | boolean> | null;
  consent_given: boolean;
  eligible: boolean;
  outcome: 'eligible' | 'deferred' | 'referred';
  reason: string | null;
  screened_by: number | null;
  created_at: string;
}

export interface IVaccinationScreeningFormData {
  responses: Record<string, string | boolean>;
  consent_given: boolean;
  eligible: boolean;
  outcome: 'eligible' | 'deferred' | 'referred';
  reason: string;
}

export interface IVaccinePackageItem {
  id?: number;
  vaccine_id: number;
  vaccine?: { id: number; name: string } | null;
  doses: number;
}

export interface IVaccinePackage {
  id: number;
  name: string;
  description: string | null;
  price: number;
  validity_days: number | null;
  is_active: boolean;
  items: IVaccinePackageItem[];
  created_at: string;
}

export interface IVaccinePackageFormData {
  name: string;
  description: string;
  price: number | null;
  validity_days: number | null;
  is_active: boolean;
  items: Pick<IVaccinePackageItem, 'vaccine_id' | 'doses'>[];
}

export interface IPatientVaccinePackageItem {
  id: number;
  vaccine_id: number;
  vaccine?: { id: number; name: string } | null;
  doses_total: number;
  doses_used: number;
  remaining_doses: number;
}

export interface IPatientVaccinePackage {
  id: number;
  patient_id: number;
  vaccine_package_id: number;
  package?: IVaccinePackage | null;
  amount_paid: number;
  purchased_at: string | null;
  expires_at: string | null;
  status: 'active' | 'exhausted' | 'expired';
  items: IPatientVaccinePackageItem[];
}

export interface IVaccinationPackageCoverage {
  package_name: string | null;
  remaining_doses: number;
}

export interface IVaccinationWorkflowVaccine {
  id: number;
  name: string;
  description: string | null;
  status: IVaccinationStatus;
  usable_lots: IVaccineLot[];
  package_coverage: IVaccinationPackageCoverage | null;
}

export interface IVaccinationOutcome {
  id: number;
  visit_id: number;
  patient_id: number;
  outcome: 'no_dose' | 'deferred' | 'referred' | 'completed';
  fee: number;
  reason: string | null;
  notes: string | null;
  created_at: string;
}

export interface IVaccinationAdverseEvent {
  id: number;
  patient_id: number;
  visit_id: number | null;
  patient_vaccination_id: number | null;
  vaccine_id: number | null;
  vaccine?: { id: number; name: string } | null;
  reaction: string;
  severity: 'mild' | 'moderate' | 'severe';
  action_taken: string | null;
  reported: boolean;
  reported_at: string | null;
  created_at: string;
}

export interface IVaccinationOutcomeFormData {
  outcome: IVaccinationOutcome['outcome'];
  fee: number | null;
  reason: string;
  notes: string;
}

export interface IVaccinationAdverseEventFormData {
  patient_vaccination_id: number | null;
  reaction: string;
  severity: IVaccinationAdverseEvent['severity'];
  action_taken: string;
  reported: boolean;
}

export interface IPatientVaccinePackageFormData {
  vaccine_package_id: number | null;
  amount_paid: number | null;
}

export interface IAdministerVaccinationFormData {
  vaccine_lot_id: number | null;
  dose_number: number | null;
  administered_date: string;
  fee: number | null;
  use_package: boolean;
  notes: string;
}

export interface IExternalVaccinationFormData {
  dose_number: number | null;
  administered_date: string;
  source_facility: string;
  notes: string;
}
