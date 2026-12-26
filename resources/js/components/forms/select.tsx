import type { ComponentProps } from 'react';
import { Fragment } from 'react';
import { ListSubheader, MenuItem } from '@mui/material';
import type { FieldValues } from 'react-hook-form';
import type { IOption } from '@/interfaces';
import Input from './input';

type Props<T extends FieldValues = FieldValues> = Omit<
  ComponentProps<typeof Input<T>>,
  'type' | 'multiline' | 'select' | 'children'
> & {
  options: Array<IOption<string | number> & { group?: string }>;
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
      {options.map((option, index) => (
        <Fragment key={option.value}>
          {option.group && options[index - 1]?.group !== option.group && (
            <ListSubheader>{option.group}</ListSubheader>
          )}
          <MenuItem value={option.value}>{option.label}</MenuItem>
        </Fragment>
      ))}
    </Input>
  );
};

export default Select;
