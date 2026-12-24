import {
  Autocomplete as MuiAutocomplete,
  TextField,
  type AutocompleteProps,
} from '@mui/material';
import { useController, type FieldValues } from 'react-hook-form';
import type { IOption } from '@/interfaces';
import type { FieldProps } from '@/types/form';

type OptionValue = string | number;

type Props<T extends FieldValues, V extends OptionValue> = FieldProps<T> &
  Omit<
    AutocompleteProps<IOption<V>, false, boolean, false>,
    | 'value'
    | 'defaultValue'
    | 'multiple'
    | 'freeSolo'
    | 'onChange'
    | 'renderInput'
  > & {
    label: string;
    placeholder?: string;
    helperText?: string;
    onChange?: (option: IOption<V> | null) => void;
  };

const Autocomplete = <T extends FieldValues, V extends OptionValue>({
  control,
  name,
  rules,
  label,
  options,
  placeholder = 'Search...',
  helperText,
  disabled,
  onChange,
  ...rest
}: Props<T, V>) => {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name, rules });

  const selectedOption =
    options.find((option) => option.value === field.value) ?? null;

  return (
    <MuiAutocomplete
      size="small"
      noOptionsText="No results found"
      isOptionEqualToValue={(option, selected) =>
        option.value === selected.value
      }
      {...rest}
      options={options}
      value={selectedOption}
      disabled={disabled || field.disabled}
      onChange={(_, option) => {
        field.onChange(option?.value ?? null);
        onChange?.(option);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          name={field.name}
          inputRef={field.ref}
          onBlur={field.onBlur}
          variant="standard"
          label={label}
          placeholder={placeholder}
          required={!!rules?.required}
          error={!!error}
          helperText={error?.message ?? helperText}
        />
      )}
    />
  );
};

export default Autocomplete;
