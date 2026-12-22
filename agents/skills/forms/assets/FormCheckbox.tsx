import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import { useId, type ReactNode } from 'react';
import {
  useController,
  type FieldValues,
  type UseControllerProps,
} from 'react-hook-form';

type FormCheckboxProps<T extends FieldValues> = Pick<
  UseControllerProps<T>,
  'name' | 'control' | 'rules'
> & {
  label: ReactNode;
  helperText?: ReactNode;
  disabled?: boolean;
};

export function FormCheckbox<T extends FieldValues>({
  name,
  control,
  rules,
  label,
  helperText,
  disabled,
}: FormCheckboxProps<T>) {
  const helperTextId = useId();
  const {
    field,
    fieldState: { error },
  } = useController({ name, control, rules });
  const message = error?.message ?? helperText;

  return (
    <FormControl error={!!error} disabled={disabled}>
      <FormControlLabel
        label={label}
        control={
          <Checkbox
            name={field.name}
            checked={!!field.value}
            onChange={(_, checked) => field.onChange(checked)}
            onBlur={field.onBlur}
            slotProps={{
              input: {
                ref: field.ref,
                'aria-invalid': !!error,
                'aria-describedby': message ? helperTextId : undefined,
              },
            }}
          />
        }
      />
      {message ? (
        <FormHelperText id={helperTextId}>{message}</FormHelperText>
      ) : null}
    </FormControl>
  );
}
