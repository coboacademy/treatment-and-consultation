import { Autocomplete, TextField, type AutocompleteProps } from '@mui/material';
import { useController, type FieldValues } from 'react-hook-form';
import type { FieldProps } from '@/types/form';

type Option = { label: string; value: string | number };

type Props<T extends FieldValues, O extends Option> = FieldProps<T> &
  Omit<
    AutocompleteProps<O, true, false, false>,
    | 'value'
    | 'defaultValue'
    | 'multiple'
    | 'freeSolo'
    | 'onChange'
    | 'renderInput'
  > & {
    label: string;
    placeholder?: string;
  };

const MultiAutocomplete = <T extends FieldValues, O extends Option>({
  control,
  name,
  rules,
  label,
  options,
  placeholder = 'Search...',
  disabled,
  ...rest
}: Props<T, O>) => {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name, rules });

  const selectedValues: Array<string | number> = field.value ?? [];
  const selectedOptions = options.filter((option) =>
    selectedValues.includes(option.value),
  );

  return (
    <Autocomplete
      disableCloseOnSelect
      noOptionsText="No results found"
      isOptionEqualToValue={(option, selected) =>
        option.value === selected.value
      }
      {...rest}
      multiple
      options={options}
      value={selectedOptions}
      disabled={disabled || field.disabled}
      onChange={(_, nextOptions) =>
        field.onChange(nextOptions.map((option) => option.value))
      }
      renderInput={(params) => (
        <TextField
          {...params}
          name={field.name}
          inputRef={field.ref}
          onBlur={field.onBlur}
          label={label}
          placeholder={placeholder}
          required={!!rules?.required}
          error={!!error}
          helperText={error?.message}
        />
      )}
    />
  );
};

export default MultiAutocomplete;
