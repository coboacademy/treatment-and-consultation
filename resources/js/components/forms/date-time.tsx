import {
  DateTimePicker as MuiDateTimePicker,
  type DateTimePickerProps,
} from '@mui/x-date-pickers/DateTimePicker';
import type { FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';
import { useDateField } from '@/hooks/use-date-field';
import { DATE_TIME_DISPLAY_FORMAT } from '@/utils/format';

type Props<T extends FieldValues = FieldValues> = FieldProps<T> &
  Omit<
    DateTimePickerProps,
    'name' | 'value' | 'defaultValue' | 'inputRef' | 'slotProps'
  > & {
    valueFormat?: string;
    slotProps?: Omit<
      NonNullable<DateTimePickerProps['slotProps']>,
      'textField'
    >;
  };

const DateTimeField = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  format = DATE_TIME_DISPLAY_FORMAT,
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
    <MuiDateTimePicker
      ampm={false}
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
