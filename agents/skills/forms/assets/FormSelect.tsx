import MenuItem from '@mui/material/MenuItem';
import type { FieldValues } from 'react-hook-form';
import {
  FormTextField,
  type FormTextFieldProps,
} from '@/components/form/FormTextField';

export interface SelectOption {
  value: string | number;
  label: string;
}

type FormSelectProps<T extends FieldValues> = Omit<
  FormTextFieldProps<T>,
  'select' | 'type' | 'children'
> & {
  options: SelectOption[];
};

export function FormSelect<T extends FieldValues>({
  options,
  ...props
}: FormSelectProps<T>) {
  return (
    <FormTextField {...(props as FormTextFieldProps<T>)} select>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </FormTextField>
  );
}
