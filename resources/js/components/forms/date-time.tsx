import {
  DateTimePicker as MuiDateTimePicker,
  type DateTimePickerProps,
} from '@mui/x-date-pickers/DateTimePicker';
import type { FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';
import { useDateField } from '@/hooks/use-date-field';

type Props<T extends FieldValues = FieldValues> = FieldProps<T> &
  Omit<
    DateTimePickerProps,
    'name' | 'value' | 'defaultValue' | 'inputRef' | 'slotProps'
  > & {
    slotProps?: Omit<
      NonNullable<DateTimePickerProps['slotProps']>,
      'textField'
    >;
  };

const DateTimeField = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  format = 'DD-MM-YYYY HH:mm',
  disabled,
  onChange,
  slotProps,
  ...rest
}: Props<T>) => {
  const { field, isFormDisabled, textFieldProps } = useDateField({
    control,
    name,
    rules,
    format,
  });

  return (
    <MuiDateTimePicker
      {...rest}
      {...field}
      format={format}
      disabled={disabled || isFormDisabled}
      onChange={(value, context) => {
        field.onChange(value);
        onChange?.(value, context);
      }}
      slotProps={{ ...slotProps, textField: textFieldProps }}
    />
  );
};

export default DateTimeField;
