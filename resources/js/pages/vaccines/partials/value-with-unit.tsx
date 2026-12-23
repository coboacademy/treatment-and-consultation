import { Box, Stack } from '@mui/material';
import type { Control, FieldValues, Path } from 'react-hook-form';

import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import type { IOption } from '@/interfaces';
import type { FieldProps } from '@/types/form';

type Props<T extends FieldValues = FieldValues> = {
  control: Control<T>;
  label: string;
  name: Path<T>;
  rules?: FieldProps<T>['rules'];
  unitName: Path<T>;
  unitRules?: FieldProps<T>['rules'];
  unitOptions?: IOption<string | number>[];
};

const AGE_UNITS = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

const ValueWithUnit = <T extends FieldValues = FieldValues>({
  control,
  label,
  name,
  rules,
  unitName,
  unitRules,
  unitOptions = AGE_UNITS,
}: Props<T>) => (
    <Stack direction="row" spacing={1}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <NumberInput control={control} name={name} label={label} rules={rules} />
      </Box>
      <Box sx={{ width: 120, flexShrink: 0 }}>
        <Select
          control={control}
          name={unitName}
          label="Unit"
          rules={unitRules}
          options={unitOptions}
        />
      </Box>
    </Stack>
  );

export default ValueWithUnit;
