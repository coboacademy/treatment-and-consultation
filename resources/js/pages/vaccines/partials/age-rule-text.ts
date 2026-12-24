import type {
  IVaccineAgeRuleFormData,
  IVaccineDoseRuleFormData,
} from '@/interfaces';

type AgeUnit = IVaccineAgeRuleFormData['min_age_unit'];

export const DAYS_PER_UNIT: Record<AgeUnit, number> = {
  day: 1,
  month: 30,
  year: 365,
};

const formatDuration = (value: number, unit: AgeUnit): string =>
  `${value} ${unit}${value === 1 ? '' : 's'}`;

export const getAgeRangeTitle = (
  ageRule?: Pick<
    IVaccineAgeRuleFormData,
    'min_age' | 'min_age_unit' | 'max_age' | 'max_age_unit'
  >,
): string => {
  if (!ageRule || ageRule.min_age === null) {
    return 'Age not set';
  }

  const minAge = formatDuration(ageRule.min_age, ageRule.min_age_unit);

  if (ageRule.max_age === null) {
    return `Age ${minAge} and over`;
  }

  return `Age ${minAge} to ${formatDuration(ageRule.max_age, ageRule.max_age_unit)}`;
};

export const getIntervalText = (
  { interval, interval_unit, interval_from }: IVaccineDoseRuleFormData,
  doseIndex: number,
): string => {
  if (doseIndex === 0) {
    return 'First dose';
  }

  if (interval === null || !interval_unit) {
    return 'Interval not set';
  }

  return `${formatDuration(interval, interval_unit)} after ${interval_from} dose`;
};

export const getScheduleDays = (
  doseRules: IVaccineDoseRuleFormData[],
): number[] | null => {
  const days: number[] = [];

  for (const [index, doseRule] of doseRules.entries()) {
    if (index === 0) {
      days.push(0);

      continue;
    }

    const { interval, interval_unit, interval_from } = doseRule;

    if (interval === null || !interval_unit) {
      return null;
    }

    const startDay = interval_from === 'first' ? 0 : days[index - 1];

    days.push(startDay + interval * DAYS_PER_UNIT[interval_unit]);
  }

  return days;
};
