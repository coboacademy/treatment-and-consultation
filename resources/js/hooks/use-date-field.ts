import dayjs, { type Dayjs } from 'dayjs';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

const INVALID_DATE = 'Invalid Date';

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
        validDate: (value) => value !== INVALID_DATE || 'Enter a valid date',
        ...(typeof validate === 'function' ? { custom: validate } : validate),
      },
    },
  });

  return {
    field: {
      name: field.name,
      inputRef: field.ref,
      value: field.value ? dayjs(field.value, format) : null,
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
