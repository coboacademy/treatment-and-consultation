import { Delete } from '@mui/icons-material';
import { Card, Grid, IconButton, Stack, Typography } from '@mui/material';
import type { Control } from 'react-hook-form';

import type { IUnit, IVaccineFormData } from '@/interfaces';
import DoseRules from './dose-rules';
import { validateWholeNumber } from './validation';
import ValueWithUnit from './value-with-unit';

type Props = {
  control: Control<IVaccineFormData>;
  ageRuleIndex: number;
  units: Pick<IUnit, 'id' | 'name'>[];
  onRemove: () => void;
};

const DAYS_PER_UNIT = { day: 1, month: 30, year: 365 };

const AgeRule = ({ control, ageRuleIndex, units, onRemove }: Props) => {
  const fieldPath = `age_rules.${ageRuleIndex}` as const;
  const title = `Age Rule ${ageRuleIndex + 1}`;

  const validateAgeRange = (
    _value: unknown,
    formValues: IVaccineFormData,
  ): true | string => {
    const ageRule = formValues.age_rules[ageRuleIndex];

    if (!ageRule || ageRule.min_age === null || ageRule.max_age === null) {
      return true;
    }

    const minAgeInDays = ageRule.min_age * DAYS_PER_UNIT[ageRule.min_age_unit];
    const maxAgeInDays = ageRule.max_age * DAYS_PER_UNIT[ageRule.max_age_unit];

    return (
      maxAgeInDays >= minAgeInDays ||
      'Max age must be greater than or equal to min age'
    );
  };

  return (
    <Card component="section" aria-label={title} sx={{ p: 2 }}>
      <Stack
        direction="row"
        sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="subtitle1" component="h4">
          {title}
        </Typography>
        <IconButton
          size="small"
          color="error"
          aria-label={`Remove ${title}`}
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
              validate: validateWholeNumber('Min age'),
              deps: [`${fieldPath}.max_age`],
            }}
            unitName={`${fieldPath}.min_age_unit`}
            unitRules={{ deps: [`${fieldPath}.max_age`] }}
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
            }}
            unitName={`${fieldPath}.max_age_unit`}
            unitRules={{ deps: [`${fieldPath}.max_age`] }}
          />
        </Grid>
        <Grid size={12}>
          <DoseRules
            control={control}
            ageRuleIndex={ageRuleIndex}
            units={units}
          />
        </Grid>
      </Grid>
    </Card>
  );
};

export default AgeRule;
