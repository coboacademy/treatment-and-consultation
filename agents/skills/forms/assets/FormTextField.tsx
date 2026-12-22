import TextField, { type TextFieldProps } from '@mui/material/TextField';
import {
  useController,
  type FieldValues,
  type UseControllerProps,
} from 'react-hook-form';

export type FormTextFieldProps<T extends FieldValues> = Pick<
  UseControllerProps<T>,
  'name' | 'control' | 'rules'
> &
  Omit<
    TextFieldProps,
    'name' | 'value' | 'defaultValue' | 'error' | 'onChange' | 'onBlur'
  >;

export function FormTextField<T extends FieldValues>({
  name,
  control,
  rules,
  helperText,
  ...props
}: FormTextFieldProps<T>) {
  const {
    field: { ref, ...field },
    fieldState: { error },
  } = useController({ name, control, rules });

  return (
    <TextField
      fullWidth
      {...props}
      {...field}
      inputRef={ref}
      error={!!error}
      helperText={error?.message ?? helperText}
    />
  );
}
