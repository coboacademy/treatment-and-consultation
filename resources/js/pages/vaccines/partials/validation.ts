import type { IVaccineAgeRuleFormData } from '@/interfaces';
import { DAYS_PER_UNIT } from './age-rule-text';

export const validateWholeNumber =
  (label: string) =>
    (value: unknown): true | string => {
      if (value === null || value === undefined || value === '') return true;

      const number = Number(value);

      if (number < 0) return `${label} cannot be negative`;

      return Number.isInteger(number) || `${label} must be a whole number`;
    };

export const validatePrice = (value: unknown): true | string =>
  /^\d+(\.\d{1,2})?$/.test(String(value)) ||
  'Enter a price with at most 2 decimals';

const getAgeRangeInDays = ({
  min_age,
  min_age_unit,
  max_age,
  max_age_unit,
}: IVaccineAgeRuleFormData): [number, number] | null =>
  min_age === null
    ? null
    : [
      min_age * DAYS_PER_UNIT[min_age_unit],
      max_age === null ? Infinity : max_age * DAYS_PER_UNIT[max_age_unit],
    ];

export const validateAgeOverlap = (
  ageRules: IVaccineAgeRuleFormData[],
  ageRuleIndex: number,
): true | string => {
  const range = getAgeRangeInDays(ageRules[ageRuleIndex]);

  if (!range) {
    return true;
  }

  const [min, max] = range;
  const overlapIndex = ageRules.slice(0, ageRuleIndex).findIndex((ageRule) => {
    const otherRange = getAgeRangeInDays(ageRule);

    if (!otherRange) {
      return false;
    }

    const [otherMin, otherMax] = otherRange;

    return min === otherMin || (min < otherMax && otherMin < max);
  });

  return (
    overlapIndex === -1 ||
    `This age range overlaps age rule ${overlapIndex + 1}`
  );
};
