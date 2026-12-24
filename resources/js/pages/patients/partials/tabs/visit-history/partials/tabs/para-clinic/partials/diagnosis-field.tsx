import { Autocomplete, TextField } from '@mui/material';
import { useController, type Control } from 'react-hook-form';

import type { IParaClinicRequestFormData } from '@/interfaces';

type Props = {
  control: Control<IParaClinicRequestFormData>;
  options: string[];
};

const DiagnosisField = ({ control, options }: Props) => {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: 'provisional_diagnosis' });

  return (
    <Autocomplete
      freeSolo
      options={options}
      value={field.value ?? ''}
      onChange={(_, value) => field.onChange(value ?? '')}
      onInputChange={(_, value) => field.onChange(value)}
      renderInput={(params) => (
        <TextField
          {...params}
          name={field.name}
          inputRef={field.ref}
          onBlur={field.onBlur}
          label="Diagnosis"
          placeholder="Enter diagnosis"
          variant="standard"
          fullWidth
          error={!!error}
          helperText={error?.message}
        />
      )}
    />
  );
};

export default DiagnosisField;
