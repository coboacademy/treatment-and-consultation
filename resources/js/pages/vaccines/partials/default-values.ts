import type {
  IVaccine,
  IVaccineAgeRule,
  IVaccineAgeRuleFormData,
  IVaccineDoseRule,
  IVaccineDoseRuleFormData,
  IVaccineFormData,
} from '@/interfaces';

export const getDefaultDoseRuleValues = (
  doseRule?: IVaccineDoseRule,
): IVaccineDoseRuleFormData => ({
  amount: doseRule?.amount ?? null,
  amount_unit_id: doseRule?.amount_unit_id ?? null,
  interval_from_previous_dose: doseRule?.interval_from_previous_dose ?? null,
  interval_from_previous_dose_unit:
    doseRule?.interval_from_previous_dose_unit ?? null,
});

export const getDefaultAgeRuleValues = (
  ageRule?: IVaccineAgeRule,
): IVaccineAgeRuleFormData => ({
  id: ageRule?.id,
  min_age: ageRule?.min_age ?? 0,
  min_age_unit: ageRule?.min_age_unit ?? 'day',
  max_age: ageRule?.max_age ?? null,
  max_age_unit: ageRule?.max_age_unit ?? 'day',
  dose_rules: ageRule?.dose_rules.map(getDefaultDoseRuleValues) ?? [
    getDefaultDoseRuleValues(),
  ],
});

export const getDefaultVaccineValues = (
  vaccine?: IVaccine,
): IVaccineFormData => ({
  name: vaccine?.name ?? '',
  description: vaccine?.description ?? '',
  price: vaccine?.price ?? null,
  age_rules: vaccine?.age_rules.map(getDefaultAgeRuleValues) ?? [],
});
