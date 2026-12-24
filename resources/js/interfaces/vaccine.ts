type AgeUnit = 'day' | 'month' | 'year';

export interface IVaccineDoseRule {
  amount: number;
  amount_unit_id: number;
  interval_from_previous_dose?: number | null;
  interval_from_previous_dose_unit?: AgeUnit | null;
}

export interface IVaccineAgeRule {
  id: number;
  min_age: number;
  min_age_unit: AgeUnit;
  max_age: number | null;
  max_age_unit: AgeUnit | null;
  dose_rules: IVaccineDoseRule[];
}

export interface IVaccine {
  id: number;
  name: string;
  description: string | null;
  price: number | null;
  age_rules: IVaccineAgeRule[];
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface IVaccineDoseRuleFormData {
  amount: number | null;
  amount_unit_id: number | null;
  interval_from_previous_dose: number | null;
  interval_from_previous_dose_unit: AgeUnit | null;
}

export interface IVaccineAgeRuleFormData {
  id?: number;
  min_age: number | null;
  min_age_unit: AgeUnit;
  max_age: number | null;
  max_age_unit: AgeUnit;
  dose_rules: IVaccineDoseRuleFormData[];
}

export interface IVaccineFormData {
  name: string;
  description: string;
  price: number | null;
  age_rules: IVaccineAgeRuleFormData[];
}
