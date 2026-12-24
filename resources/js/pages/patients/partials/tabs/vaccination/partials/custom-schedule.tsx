import { Add, RemoveCircleOutlined } from '@mui/icons-material';
import { Button, IconButton, Stack } from '@mui/material';
import { useFieldArray, type Control } from 'react-hook-form';

import Input from '@/components/forms/input';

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
        <Stack
          key={field.id}
          direction="row"
          sx={{ alignItems: 'center', gap: 1 }}
        >
          <Input
            control={control}
            name={`dates.${index}.date`}
            type="date"
            variant="outlined"
            label={`Dose ${index + 1} scheduled date`}
            rules={{ required: 'This field is required' }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {fields.length > 1 && (
            <IconButton
              onClick={() => remove(index)}
              aria-label={`Remove dose ${index + 1}`}
            >
              <RemoveCircleOutlined />
            </IconButton>
          )}
        </Stack>
      ))}
      <Button
        sx={{ alignSelf: 'flex-start' }}
        disabled={fields.length >= MAX_DOSES}
        startIcon={<Add sx={{ fontSize: 16 }} />}
        onClick={() => append({ date: '' })}
      >
        Add dose
      </Button>
    </>
  );
};

export default CustomSchedule;
