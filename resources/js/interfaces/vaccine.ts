type AgeUnit = 'day' | 'month' | 'year';
type IntervalStart = 'previous' | 'first';

export interface IVaccineDoseRule {
  interval?: number | null;
  interval_unit?: AgeUnit | null;
  interval_from: IntervalStart;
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
  interval: number | null;
  interval_unit: AgeUnit | null;
  interval_from: IntervalStart;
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
