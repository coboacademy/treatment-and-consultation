import { Box, Grid, Typography } from '@mui/material';
import { useController, type Control } from 'react-hook-form';

import Checkbox from '@/components/forms/checkbox';
import CheckboxGroup from '@/components/forms/checkbox-group';
import Input from '@/components/forms/input';
import type { IConsultationFormData } from '@/interfaces';

import type { OptionType } from '../consultation-template';
import { SYMPTOM_NOTE_FIELDS, type SymptomKey } from './symptom-groups';

type Props = {
  title: string;
  name: SymptomKey;
  options: OptionType[];
  control: Control<IConsultationFormData>;
};

const ConsultationSection = ({
  title,
  name,
  options,
  control,
}: Props) => {
  const hasNormalOption = options.some((option) => option.value === 'NORMAL');
  const checkboxOptions = options.filter((option) => option.value !== 'NORMAL');
  const othersName = SYMPTOM_NOTE_FIELDS[name];
  const { field: othersField } = useController({ control, name: othersName });

  return (
    <Grid size={12}>
      <Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: hasNormalOption ? 'space-between' : 'flex-start',
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 600, color: 'text.primary' }}
          >
            {title}
          </Typography>
          {hasNormalOption && (
            <Checkbox
              control={control}
              name={name}
              value="NORMAL"
              exclusive
              label="Normal"
              size="small"
              sx={{ p: 0.5 }}
              onCheckedChange={(checked) => {
                if (checked) {
                  othersField.onChange('');
                }
              }}
            />
          )}
        </Box>
        <CheckboxGroup
          control={control}
          name={name}
          options={checkboxOptions}
          exclusiveValue={hasNormalOption ? 'NORMAL' : undefined}
          grid
          checkboxProps={{ size: 'small', sx: { p: 0.5 } }}
        />
        <Input
          control={control}
          name={othersName}
          label="Others"
          placeholder="Specify other symptoms..."
        />
      </Box>
    </Grid>
  );
};

export default ConsultationSection;
