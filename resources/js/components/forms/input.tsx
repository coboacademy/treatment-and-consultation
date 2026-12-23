import type { ChangeEvent, FocusEvent, WheelEvent } from 'react';
import { TextField, type TextFieldProps } from '@mui/material';
import { useForkRef } from '@mui/material/utils';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

type Props<T extends FieldValues = FieldValues> = FieldProps<T> &
  Omit<
    TextFieldProps,
    'name' | 'value' | 'defaultValue' | 'required' | 'error'
  >;

const blurOnWheel = (event: WheelEvent<HTMLElement>) => {
  if (event.target instanceof HTMLElement) {
    event.target.blur();
  }
};

const Input = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  type,
  size = 'small',
  variant = 'standard',
  fullWidth = true,
  helperText,
  inputRef,
  onChange,
  onBlur,
  ...rest
}: Props<T>) => {
  const {
    field: { ref, value, ...field },
    fieldState: { error },
  } = useController({ control, name, rules });
  const handleRef = useForkRef(ref, inputRef);
  const isNumber = type === 'number';

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const nextValue = event.target.value;

    if (isNumber) {
      field.onChange(nextValue === '' ? null : Number(nextValue));
    } else {
      field.onChange(nextValue);
    }

    onChange?.(event);
  };

  const handleBlur = (
    event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    field.onBlur();
    onBlur?.(event);
  };

  return (
    <TextField
      onWheel={isNumber ? blurOnWheel : undefined}
      {...rest}
      {...field}
      type={type}
      size={size}
      variant={variant}
      fullWidth={fullWidth}
      value={value ?? ''}
      inputRef={handleRef}
      onChange={handleChange}
      onBlur={handleBlur}
      required={!!rules?.required}
      error={!!error}
      helperText={error?.message ?? helperText}
    />
  );
};

export default Input;
