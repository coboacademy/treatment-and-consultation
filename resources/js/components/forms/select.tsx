import type { ComponentProps } from 'react';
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
  const menuItems = options.flatMap((option, index) => {
    const item = (
      <MenuItem key={option.value} value={option.value}>
        {option.label}
      </MenuItem>
    );

    if (option.group && options[index - 1]?.group !== option.group) {
      return [
        <ListSubheader key={`group-${option.value}`}>
          {option.group}
        </ListSubheader>,
        item,
      ];
    }

    return [item];
  });

  return (
    <Input {...rest} select>
      {clearable && <MenuItem value="">None</MenuItem>}
      {menuItems}
    </Input>
  );
};

export default Select;
