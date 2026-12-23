import { Add, Delete } from '@mui/icons-material';
import {
  Button,
  FormHelperText,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useFieldArray, useFormState, type Control } from 'react-hook-form';

import type { IUnit, IVaccineFormData } from '@/interfaces';
import { getDefaultDoseRuleValues } from './default-values';
import { validateWholeNumber } from './validation';
import ValueWithUnit from './value-with-unit';

type Props = {
  control: Control<IVaccineFormData>;
  ageRuleIndex: number;
  units: Pick<IUnit, 'id' | 'name'>[];
};

const validateAmount = (value: unknown): true | string =>
  Number(value) > 0 || 'Amount must be greater than 0';

const DoseRules = ({ control, ageRuleIndex, units }: Props) => {
  const name = `age_rules.${ageRuleIndex}.dose_rules` as const;
  const { fields, append, remove } = useFieldArray({
    control,
    name,
    rules: { required: 'Add at least one dose' },
  });
  const { errors } = useFormState({ control });
  const listError = errors.age_rules?.[ageRuleIndex]?.dose_rules;
  const listErrorMessage = listError?.root?.message ?? listError?.message;
  const unitOptions = units.map((unit) => ({
    value: unit.id,
    label: unit.name,
  }));

  return (
    <Stack spacing={2}>
      {fields.map((field, doseRuleIndex) => {
        const title = `Dose ${doseRuleIndex + 1}`;
        const isFollowUpDose = doseRuleIndex > 0;

        return (
          <Stack
            key={field.id}
            spacing={1}
            sx={{ pt: 2, borderTop: 1, borderColor: 'divider' }}
          >
            <Stack
              direction="row"
              sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Typography variant="subtitle2" component="h5">
                {title}
              </Typography>
              <IconButton
                size="small"
                color="error"
                aria-label={`Remove ${title}`}
                onClick={() => remove(doseRuleIndex)}
              >
                <Delete fontSize="small" />
              </IconButton>
            </Stack>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <ValueWithUnit
                  control={control}
                  label="Amount"
                  name={`${name}.${doseRuleIndex}.amount`}
                  rules={{
                    required: 'This field is required',
                    validate: validateAmount,
                  }}
                  unitName={`${name}.${doseRuleIndex}.amount_unit_id`}
                  unitRules={{ required: 'Select a unit' }}
                  unitOptions={unitOptions}
                />
              </Grid>
              {isFollowUpDose && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <ValueWithUnit
                    control={control}
                    label="Interval From Previous Dose"
                    name={`${name}.${doseRuleIndex}.interval_from_previous_dose`}
                    rules={{
                      required: 'This field is required',
                      validate: validateWholeNumber('Interval'),
                    }}
                    unitName={`${name}.${doseRuleIndex}.interval_from_previous_dose_unit`}
                    unitRules={{ required: 'Select a unit' }}
                  />
                </Grid>
              )}
            </Grid>
          </Stack>
        );
      })}
      {listErrorMessage && (
        <FormHelperText error>{listErrorMessage}</FormHelperText>
      )}
      <Button
        type="button"
        variant="outlined"
        size="small"
        startIcon={<Add sx={{ fontSize: 16 }} />}
        onClick={() => append(getDefaultDoseRuleValues())}
        sx={{ alignSelf: 'flex-start' }}
      >
        Add Dose
      </Button>
    </Stack>
  );
};

export default DoseRules;
