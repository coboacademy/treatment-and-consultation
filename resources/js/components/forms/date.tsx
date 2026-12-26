import {
  DatePicker as MuiDatePicker,
  type DatePickerProps,
} from '@mui/x-date-pickers/DatePicker';
import type { FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';
import { useDateField } from '@/hooks/use-date-field';
import { DATE_DISPLAY_FORMAT } from '@/utils/format';

type Props<T extends FieldValues = FieldValues> = FieldProps<T> &
  Omit<
    DatePickerProps,
    'name' | 'value' | 'defaultValue' | 'inputRef' | 'slotProps'
  > & {
    valueFormat?: string;
    slotProps?: Omit<NonNullable<DatePickerProps['slotProps']>, 'textField'>;
  };

const DatePicker = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  format = DATE_DISPLAY_FORMAT,
  valueFormat,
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
    valueFormat,
  });

  return (
    <MuiDatePicker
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

export default DatePicker;
