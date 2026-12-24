import { Add, Delete } from '@mui/icons-material';
import { Button, Grid, IconButton, Stack } from '@mui/material';
import { useFieldArray, type Control } from 'react-hook-form';

import DateInput from '@/components/forms/date';

import type { CourseFormData } from '../types';

type Props = {
  control: Control<CourseFormData>;
};

const MAX_DOSES = 100;

const CustomSchedule = ({ control }: Props) => {
  const { fields, append, remove } = useFieldArray({ control, name: 'dates' });

  return (
    <>
      {fields.map((field, index) => (
        <Grid key={field.id} size={{ xs: 12, md: 6 }}>
          <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1 }}>
            <DateInput
              control={control}
              name={`dates.${index}.date`}
              valueFormat="YYYY-MM-DD"
              label={`Dose ${index + 1} Scheduled Date`}
              rules={{ required: 'This field is required' }}
            />
            {fields.length > 1 && (
              <IconButton
                color="error"
                onClick={() => remove(index)}
                aria-label={`Remove dose ${index + 1}`}
                sx={{ mt: 3 }}
              >
                <Delete fontSize="small" />
              </IconButton>
            )}
          </Stack>
        </Grid>
      ))}
      <Grid size={12}>
        <Button
          type="button"
          variant="outlined"
          disabled={fields.length >= MAX_DOSES}
          startIcon={<Add sx={{ fontSize: 16 }} />}
          onClick={() => append({ date: '' })}
        >
          Add Dose
        </Button>
      </Grid>
    </>
  );
};

export default CustomSchedule;
