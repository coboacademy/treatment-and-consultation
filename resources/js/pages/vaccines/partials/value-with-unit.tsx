import { Box, Stack } from '@mui/material';
import type { Control, FieldValues, Path } from 'react-hook-form';

import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import type { FieldProps } from '@/types/form';

type Props<T extends FieldValues = FieldValues> = {
  control: Control<T>;
  label: string;
  hideLabel?: boolean;
  name: Path<T>;
  rules?: FieldProps<T>['rules'];
  unitName: Path<T>;
  unitRules?: FieldProps<T>['rules'];
};

const AGE_UNITS = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

const ValueWithUnit = <T extends FieldValues = FieldValues>({
  control,
  label,
  hideLabel = false,
  name,
  rules,
  unitName,
  unitRules,
}: Props<T>) => (
    <Stack direction="row" spacing={1}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <NumberInput
          control={control}
          name={name}
          label={hideLabel ? undefined : label}
          rules={rules}
          slotProps={{
            htmlInput: { 'aria-label': hideLabel ? label : undefined },
          }}
        />
      </Box>
      <Box sx={{ width: 120, flexShrink: 0 }}>
        <Select
          control={control}
          name={unitName}
          label={hideLabel ? undefined : 'Unit'}
          rules={unitRules}
          options={AGE_UNITS}
          slotProps={{
            htmlInput: { 'aria-label': hideLabel ? `${label} unit` : undefined },
          }}
        />
      </Box>
    </Stack>
  );

export default ValueWithUnit;
