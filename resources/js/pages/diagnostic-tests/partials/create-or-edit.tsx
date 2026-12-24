import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IDiagnosticTest, IDiagnosticTestFormData } from '@/interfaces';

type Props = {
  diagnosticTest?: IDiagnosticTest;
};

const getDefaultDiagnosticTestValues = (
  diagnosticTest?: IDiagnosticTest,
): IDiagnosticTestFormData => ({
  name: diagnosticTest?.name ?? '',
  price: diagnosticTest?.price ?? null,
  description: diagnosticTest?.description ?? '',
});

const DiagnosticTestForm = ({ diagnosticTest }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IDiagnosticTestFormData>({
    defaultValues: getDefaultDiagnosticTestValues(diagnosticTest),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IDiagnosticTestFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (diagnosticTest) {
      router.put(
        route('diagnostic-tests.update', diagnosticTest.id),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(route('diagnostic-tests.store'), { ...data }, visitOptions);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Input
              control={control}
              name="name"
              label="Name"
              placeholder="e.g. CBC"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <NumberInput
              control={control}
              name="price"
              label="Price ($)"
              placeholder="e.g. 12.50"
              rules={{
                required: 'This field is required',
                min: { value: 0, message: 'Enter a price of 0 or more' },
              }}
              slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="description"
              label="Description"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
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
          {diagnosticTest ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default DiagnosticTestForm;
