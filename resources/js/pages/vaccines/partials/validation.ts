export const validateWholeNumber =
  (label: string) =>
    (value: unknown): true | string => {
      if (value === null || value === undefined || value === '') return true;

      const number = Number(value);

      if (number < 0) return `${label} cannot be negative`;

      return Number.isInteger(number) || `${label} must be a whole number`;
    };
