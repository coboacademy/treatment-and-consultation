import { useId, type ReactNode } from 'react';
import {
  Checkbox as MuiCheckbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  type CheckboxProps as MuiCheckboxProps,
} from '@mui/material';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

type Props<T extends FieldValues = FieldValues> = FieldProps<T> & {
  label?: ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  value?: string | number;
  exclusive?: boolean;
  exclusiveValue?: string | number;
  onCheckedChange?: (checked: boolean) => void;
} & Omit<
  MuiCheckboxProps,
  | 'checked'
  | 'defaultChecked'
  | 'disabled'
  | 'name'
  | 'onChange'
  | 'required'
  | 'slotProps'
  | 'value'
>;

const Checkbox = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  label,
  ariaLabel,
  disabled = false,
  value,
  exclusive = false,
  exclusiveValue,
  onCheckedChange,
  ...rest
}: Props<T>) => {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name, rules });
  const helperTextId = useId();
  const isDisabled = disabled || field.disabled;
  const required = !!rules?.required;
  const fieldValues: Array<string | number> | null =
    value !== undefined
      ? Array.isArray(field.value)
        ? (field.value as Array<string | number>)
        : []
      : null;
  const checked = fieldValues
    ? value !== undefined && fieldValues.includes(value)
    : field.value === true;

  const handleChange = (nextChecked: boolean) => {
    if (fieldValues && value !== undefined) {
      const nextValues = nextChecked
        ? exclusive
          ? [value]
          : [
            ...fieldValues.filter(
              (fieldValue) =>
                fieldValue !== exclusiveValue && fieldValue !== value,
            ),
            value,
          ]
        : fieldValues.filter((fieldValue) => fieldValue !== value);

      field.onChange(nextValues);
    } else {
      field.onChange(nextChecked);
    }

    onCheckedChange?.(nextChecked);
  };

  const checkbox = (
    <MuiCheckbox
      {...rest}
      checked={checked}
      disabled={isDisabled}
      name={field.name}
      onChange={(_, nextChecked) => handleChange(nextChecked)}
      onBlur={field.onBlur}
      required={required}
      value={value}
      slotProps={{
        input: {
          ref: field.ref,
          'aria-label': label ? undefined : ariaLabel,
          'aria-describedby': error ? helperTextId : undefined,
        },
      }}
    />
  );

  return (
    <FormControl error={!!error} required={required} disabled={isDisabled}>
      {label ? (
        <FormControlLabel
          control={checkbox}
          disabled={isDisabled}
          label={label}
          required={required}
        />
      ) : (
        checkbox
      )}
      {error?.message && (
        <FormHelperText id={helperTextId}>{error.message}</FormHelperText>
      )}
    </FormControl>
  );
};

export default Checkbox;
