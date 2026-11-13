import { FormHelperText, SelectProps } from '@mui/material';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import MuiSelect from '@mui/material/Select';
import {
  useController,
  type Control,
  type FieldValues,
  type Path,
  type RegisterOptions,
} from 'react-hook-form';
import { IOption } from '@/interfaces/IOption';
import { useTranslation } from 'react-i18next';

type Props<T extends FieldValues = FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  rules?: Omit<
    RegisterOptions<T, Path<T>>,
    'valueAsNumber' | 'valueAsDate' | 'setValueAs' | 'disabled'
  >;
  options: IOption<any>[];
  clearable?: boolean;
} & SelectProps;

const Select = <T extends FieldValues = FieldValues>({
  control,
  name,
  rules,
  options,
  fullWidth = true,
  clearable = false,
  ...rest
}: Props<T>) => {
  const { t } = useTranslation();
  const { field, fieldState } = useController({
    control,
    name,
    rules,
  });

  return (
    <FormControl
      variant={rest.variant ?? "standard"}
      fullWidth={fullWidth}
      size={rest.size ?? "small"}
      error={!!fieldState.error}
      required={!!rules?.required}
    >
      <InputLabel id={name}>{rest.label}</InputLabel>
      <MuiSelect
        labelId={name}
        {...field}
        {...rest}
        value={clearable ? (field.value ?? '') : field.value}
        size={rest.size ?? 'small'}
        variant={rest.variant ?? 'standard'}
      >
        {clearable && <MenuItem value="">{t('common.none')}</MenuItem>}
        {options.map((opt) => (
          <MenuItem key={opt.value} value={opt.value}>
            {opt.label}
          </MenuItem>
        ))}
      </MuiSelect>
      {fieldState.error && (
        <FormHelperText>{fieldState.error.message}</FormHelperText>
      )}
    </FormControl>
  );
};

export default Select;
