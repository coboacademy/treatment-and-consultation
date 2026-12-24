import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Add, Save } from '@mui/icons-material';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  FormHelperText,
  Grid,
  InputAdornment,
  Stack,
  Typography,
} from '@mui/material';
import { useFieldArray, useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import type { IVaccine, IVaccineFormData } from '@/interfaces';
import AgeRule from './age-rule';
import {
  getDefaultAgeRuleValues,
  getDefaultVaccineValues,
} from './default-values';
import { validatePrice } from './validation';

type Props = {
  vaccine?: IVaccine;
};

const VaccineForm = ({ vaccine }: Props) => {
  const { closeModal } = useModal();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IVaccineFormData>({
    defaultValues: getDefaultVaccineValues(vaccine),
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'age_rules',
    keyName: 'fieldId',
    rules: { required: 'Add at least one age rule' },
  });
  const ageRulesErrorMessage =
    errors.age_rules?.root?.message ?? errors.age_rules?.message;

  const onSubmit = handleSubmit((data) => {
    const payload = {
      ...data,
      age_rules: data.age_rules.map((ageRule) => ({
        ...ageRule,
        dose_rules: ageRule.dose_rules.map((doseRule) => ({ ...doseRule })),
      })),
    };
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (serverErrors: Record<string, string>) => {
        Object.entries(serverErrors).forEach(([field, message]) => {
          setError(field as Path<IVaccineFormData>, {
            type: 'server',
            message,
          });
        });
        toast(`Unable to ${vaccine ? 'update' : 'create'} vaccine`, {
          variant: 'error',
          description: Object.values(serverErrors)[0],
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (vaccine) {
      router.put(route('vaccines.update', vaccine.id), payload, visitOptions);

      return;
    }

    router.post(route('vaccines.store'), payload, visitOptions);
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        <Typography variant="h6" component="h3" sx={{ mb: 3 }}>
          General Information
        </Typography>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Input
              control={control}
              name="name"
              label="Name"
              placeholder="Enter name"
              rules={{
                required: 'This field is required',
                minLength: {
                  value: 2,
                  message: 'Name must be at least 2 characters',
                },
                maxLength: {
                  value: 255,
                  message: 'Name must be at most 255 characters',
                },
              }}
            />
          </Grid>
          <Grid size={12}>
            <NumberInput
              control={control}
              name="price"
              label="Price"
              rules={{
                required: 'This field is required',
                min: { value: 0, message: 'Enter a price of 0 or more' },
                validate: validatePrice,
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="description"
              label="Description"
              rules={{
                maxLength: {
                  value: 2000,
                  message: 'Description must be at most 2000 characters',
                },
              }}
            />
          </Grid>
        </Grid>
        <Typography variant="h6" component="h3" sx={{ my: 3 }}>
          Age Rules
        </Typography>
        <Stack spacing={2}>
          {fields.length === 0 && (
            <Typography sx={{ color: 'text.secondary' }}>
              No age rules yet. Add one to set the doses for an age range.
            </Typography>
          )}
          {fields.map((field, ageRuleIndex) => (
            <AgeRule
              key={field.fieldId}
              control={control}
              ageRuleIndex={ageRuleIndex}
              onRemove={() => remove(ageRuleIndex)}
            />
          ))}
          {ageRulesErrorMessage && (
            <FormHelperText error>{ageRulesErrorMessage}</FormHelperText>
          )}
          <Button
            type="button"
            variant="outlined"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={() => append(getDefaultAgeRuleValues())}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add Age Rule
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={() => closeModal()}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {vaccine ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccineForm;
