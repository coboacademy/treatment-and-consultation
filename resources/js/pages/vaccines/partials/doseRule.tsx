import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import ValueWithUnit from './valueWithUnit';
import { Control, useFieldArray } from 'react-hook-form';
import { Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import { IVaccineFormData } from '@/interfaces/IVaccine';
import { IUnit } from '@/interfaces/IUnit';
type Props = {
  control: Control<IVaccineFormData>;
  ageRuleIndex: number;
  units: IUnit[];
};
const DoseRule = ({ control, ageRuleIndex, units }: Props) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `age_rules.${ageRuleIndex}.dose_rules`,
  });
  const handleAppend = () => {
    append({
      amount: 0,
      amount_unit_id: 1,
    });
  };
  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          my: 2,
        }}
      >
        <Typography sx={{ fontSize: 18, fontWeight: 'medium' }}>
          {'Doses'}
        </Typography>
        <Button
          onClick={handleAppend}
          startIcon={<Plus sx={{ fontSize: 16 }} />}
          variant="contained"
          color="secondary"
          size="small"
          sx={{ borderRadius: 0 }}
        >
          {'New Dose'}
        </Button>
      </Box>
      <Stack spacing={1}>
        {fields.map((field, doseRuleIndex) => (
          <DoseRow
            key={field.id}
            control={control}
            ageRuleIndex={ageRuleIndex}
            doseRuleIndex={doseRuleIndex}
            units={units}
            onRemove={() => remove(doseRuleIndex)}
          />
        ))}
      </Stack>
    </Box>
  );
};
type DoseRowProps = {
  ageRuleIndex: number;
  doseRuleIndex: number;
  control: Control<IVaccineFormData>;
  onRemove: () => void;
  units: IUnit[];
};
const DoseRow = ({
  control,
  doseRuleIndex,
  ageRuleIndex,
  onRemove,
  units,
}: DoseRowProps) => {
  const validateAmount = (value: unknown): true | string => {
    const amount = Number(value);
    if (!Number.isFinite(amount))
      return '{{label}} must be a number'.replace(
        '{{label}}',
        String('Amount'),
      );
    if (amount <= 0) return 'Amount must be greater than 0';
    return true;
  };
  const validateInterval = (value: unknown): true | string => {
    const interval = Number(value);
    if (!Number.isFinite(interval))
      return '{{label}} must be a number'.replace(
        '{{label}}',
        String('Interval'),
      );
    if (interval < 0)
      return '{{label}} cannot be negative'.replace(
        '{{label}}',
        String('Interval'),
      );
    if (!Number.isInteger(interval))
      return '{{label}} must be a whole number'.replace(
        '{{label}}',
        String('Interval'),
      );
    return true;
  };
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        border: 1,
        borderColor: 'divider',
        p: 1,
      }}
    >
      <Typography>
        {'Dose {{number}}'.replace('{{number}}', String(doseRuleIndex + 1))}
      </Typography>
      {doseRuleIndex > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography>{'Interval'}</Typography>
          <ValueWithUnit
            control={control}
            name={`age_rules.${ageRuleIndex}.dose_rules.${doseRuleIndex}.interval_from_previous_dose`}
            selectionName={`age_rules.${ageRuleIndex}.dose_rules.${doseRuleIndex}.interval_from_previous_dose_unit`}
            rules={{
              required: 'Interval is required',
              validate: {
                nonNegative: validateInterval,
              },
            }}
            selectionRules={{ required: 'Select a unit' }}
          />
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography>{'Amount'}</Typography>
        <ValueWithUnit
          control={control}
          name={`age_rules.${ageRuleIndex}.dose_rules.${doseRuleIndex}.amount`}
          selectionName={`age_rules.${ageRuleIndex}.dose_rules.${doseRuleIndex}.amount_unit_id`}
          selectionOptions={units.map((u) => ({ label: u.name, value: u.id }))}
          rules={{
            required: 'Amount is required',
            validate: {
              positive: validateAmount,
            },
          }}
          selectionRules={{ required: 'Select a unit' }}
        />
        <IconButton onClick={onRemove} color="error">
          <DeleteIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Box>
    </Box>
  );
};
export default DoseRule;
