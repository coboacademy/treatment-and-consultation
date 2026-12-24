import { useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

const parseDate = (value: string, format: string) =>
  ISO_DATE_PREFIX.test(value) ? dayjs(value) : dayjs(value, format);

type Options<T extends FieldValues> = FieldProps<T> & {
  format: string;
  valueFormat?: string;
};

export const useDateField = <T extends FieldValues>({
  control,
  name,
  rules,
  format,
  valueFormat = format,
}: Options<T>) => {
  const validate = rules?.validate;
  const [pickedDate, setPickedDate] = useState<Dayjs | null>(null);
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
          !value || parseDate(value, valueFormat).isValid() || 'Enter a valid date',
        ...(typeof validate === 'function' ? { custom: validate } : validate),
      },
    },
  });

  const getValue = () => {
    if (!field.value) {
      return null;
    }

    return pickedDate?.format(valueFormat) === field.value
      ? pickedDate
      : parseDate(field.value, valueFormat);
  };

  return {
    field: {
      name: field.name,
      inputRef: field.ref,
      value: getValue(),
      onChange: (value: Dayjs | null) => {
        setPickedDate(value);
        field.onChange(value ? value.format(valueFormat) : '');
      },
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
