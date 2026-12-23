import type { ComponentProps } from 'react';
import { MenuItem } from '@mui/material';
import type { FieldValues } from 'react-hook-form';
import type { IOption } from '@/interfaces';
import Input from './input';

type Props<T extends FieldValues = FieldValues> = Omit<
  ComponentProps<typeof Input<T>>,
  'type' | 'multiline' | 'select' | 'children'
> & {
  options: IOption<string | number>[];
  clearable?: boolean;
};

const Select = <T extends FieldValues = FieldValues>({
  options,
  clearable = false,
  ...rest
}: Props<T>) => {
  return (
    <Input {...rest} select>
      {clearable && <MenuItem value="">None</MenuItem>}
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Input>
  );
};

export default Select;
