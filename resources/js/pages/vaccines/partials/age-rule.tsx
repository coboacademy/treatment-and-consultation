import { Delete } from '@mui/icons-material';
import { Card, Grid, IconButton, Stack, Typography } from '@mui/material';
import { useWatch, type Control } from 'react-hook-form';

import type { IVaccineFormData } from '@/interfaces';
import { DAYS_PER_UNIT, getAgeRangeTitle } from './age-rule-text';
import DoseRules from './dose-rules';
import { validateAgeOverlap, validateWholeNumber } from './validation';
import ValueWithUnit from './value-with-unit';

type Props = {
  control: Control<IVaccineFormData>;
  ageRuleIndex: number;
  onRemove: () => void;
};

const AgeRule = ({ control, ageRuleIndex, onRemove }: Props) => {
  const fieldPath = `age_rules.${ageRuleIndex}` as const;
  const label = `Age Rule ${ageRuleIndex + 1}`;
  const ageRule = useWatch({ control, name: fieldPath });

  const validateAgeRange = (
    _value: unknown,
    formValues: IVaccineFormData,
  ): true | string => {
    const values = formValues.age_rules[ageRuleIndex];

    if (!values || values.min_age === null || values.max_age === null) {
      return true;
    }

    const minAgeInDays = values.min_age * DAYS_PER_UNIT[values.min_age_unit];
    const maxAgeInDays = values.max_age * DAYS_PER_UNIT[values.max_age_unit];

    return (
      maxAgeInDays >= minAgeInDays ||
      'Max age must be greater than or equal to min age'
    );
  };

  return (
    <Card component="section" aria-label={label} sx={{ p: 2 }}>
      <Stack
        direction="row"
        sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="subtitle1" component="h4">
          {getAgeRangeTitle(ageRule)}
        </Typography>
        <IconButton
          size="small"
          color="error"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        >
          <Delete fontSize="small" />
        </IconButton>
      </Stack>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <ValueWithUnit
            control={control}
            label="Min Age"
            name={`${fieldPath}.min_age`}
            rules={{
              required: 'This field is required',
              validate: {
                wholeNumber: validateWholeNumber('Min age'),
                overlap: (_value: unknown, formValues: IVaccineFormData) =>
                  validateAgeOverlap(formValues.age_rules, ageRuleIndex),
              },
              deps: [`${fieldPath}.max_age`],
            }}
            unitName={`${fieldPath}.min_age_unit`}
            unitRules={{
              deps: [`${fieldPath}.min_age`, `${fieldPath}.max_age`],
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ValueWithUnit
            control={control}
            label="Max Age"
            name={`${fieldPath}.max_age`}
            rules={{
              validate: {
                wholeNumber: validateWholeNumber('Max age'),
                ageRange: validateAgeRange,
              },
              deps: [`${fieldPath}.min_age`],
            }}
            unitName={`${fieldPath}.max_age_unit`}
            unitRules={{
              deps: [`${fieldPath}.min_age`, `${fieldPath}.max_age`],
            }}
          />
        </Grid>
        <Grid size={12}>
          <DoseRules control={control} ageRuleIndex={ageRuleIndex} />
        </Grid>
      </Grid>
    </Card>
  );
};

export default AgeRule;
