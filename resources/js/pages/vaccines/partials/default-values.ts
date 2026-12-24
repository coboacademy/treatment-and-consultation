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
  interval: doseRule?.interval ?? null,
  interval_unit: doseRule?.interval_unit ?? null,
  interval_from: doseRule?.interval_from ?? 'previous',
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
