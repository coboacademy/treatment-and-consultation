import { useForm } from 'react-hook-form';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { IDiagnosticTest, IDiagnosticTestFormData } from '@/interfaces';
import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useToast } from '@/components/ui/toast';
import { useModal } from '@/components/ui/modal';
import { Save } from '@mui/icons-material';

interface DiagnosticTestFormProps {
  diagnosticTest?: IDiagnosticTest;
}

const DiagnosticTestForm = ({ diagnosticTest }: DiagnosticTestFormProps) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const { control, handleSubmit } = useForm<IDiagnosticTestFormData>({
    defaultValues: diagnosticTest,
  });

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    if (diagnosticTest) {
      router.put(
        `/settings/diagnostic-tests/${diagnosticTest.id}`,
        { ...data },
        {
          onSuccess: () => {
            closeModal();
          },
          onFinish: () => {
            setIsProcessing(false);
          },
        },
      );

      return;
    }

    router.post(
      '/settings/diagnostic-tests',
      { ...data },
      {
        onSuccess: () => {
          closeModal();
        },
        onError: (errors) => {
          if (errors.name) {
            toast('Unable to create diagnostic test', {
              variant: 'error',
              description: errors.name,
            });
          }
        },
        onFinish: () => {
          setIsProcessing(false);
        },
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Grid container spacing={2}>
          <Grid size={{ md: 12 }}>
            <Input
              label="Name"
              control={control}
              placeholder="e.g. CBC"
              name="name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <NumberInput
              label="Price ($)"
              control={control}
              name="price"
              placeholder="e.g. 12.50"
              rules={{
                required: 'This field is required',
                validate: (value) =>
                  value == null ||
                  value === '' ||
                  /^\d*\.?\d+$/.test(String(value)) ||
                  'Enter a valid number',
              }}
              slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea
              label="Description"
              control={control}
              name="description"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={() => closeModal()} variant="outlined" color="secondary">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          Save
        </Button>
      </DialogActions>
    </Box>
  );
};

export default DiagnosticTestForm;
