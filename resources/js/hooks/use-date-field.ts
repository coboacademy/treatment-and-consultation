import dayjs, { type Dayjs } from 'dayjs';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

// Laravel sends ISO dates, while edited values are stored in the display format.
const parseDate = (value: string, format: string) =>
  ISO_DATE_PREFIX.test(value) ? dayjs(value) : dayjs(value, format);

type Options<T extends FieldValues> = FieldProps<T> & { format: string };

export const useDateField = <T extends FieldValues>({
  control,
  name,
  rules,
  format,
}: Options<T>) => {
  const validate = rules?.validate;
  const {
    field,
    fieldState: { error },
  } = useController({
    control,
    name,
    rules: {
      ...rules,
      validate: {
        validDate: (value) =>
          !value || parseDate(value, format).isValid() || 'Enter a valid date',
        ...(typeof validate === 'function' ? { custom: validate } : validate),
      },
    },
  });

  return {
    field: {
      name: field.name,
      inputRef: field.ref,
      value: field.value ? parseDate(field.value, format) : null,
      onChange: (value: Dayjs | null) =>
        field.onChange(value ? value.format(format) : ''),
    },
    isFormDisabled: field.disabled,
    textFieldProps: {
      fullWidth: true,
      size: 'small',
      variant: 'standard',
      required: !!rules?.required,
      onBlur: field.onBlur,
      ...(error && { error: true, helperText: error.message }),
    },
  } as const;
};
