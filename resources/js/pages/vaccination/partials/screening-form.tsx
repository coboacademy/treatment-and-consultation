import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/toast';
import Checkbox from '@/components/forms/checkbox';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccineId: number | null;
  onClose: () => void;
};

type ScreeningFormValues = {
  fever: boolean;
  allergy: boolean;
  immunocompromised: boolean;
  pregnancy: boolean;
  previousReaction: boolean;
  consent_given: boolean;
  eligible: boolean;
  outcome: 'eligible' | 'deferred' | 'referred';
  reason: string;
};

const ScreeningForm = ({ patientId, visitId, vaccineId, onClose }: Props) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit } = useForm<ScreeningFormValues>({
    defaultValues: {
      fever: false,
      allergy: false,
      immunocompromised: false,
      pregnancy: false,
      previousReaction: false,
      consent_given: true,
      eligible: true,
      outcome: 'eligible',
      reason: '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    if (!vaccineId) {
      toast('Unable to save vaccination', {
        variant: 'error',
        description: 'Select a vaccine first.',
      });
      return;
    }

    setIsProcessing(true);
    router.post(
      `/vaccination/patients/${patientId}/screening`,
      {
        vaccine_id: vaccineId,
        visit_id: visitId,
        responses: {
          fever: data.fever,
          allergy: data.allergy,
          immunocompromised: data.immunocompromised,
          pregnancy: data.pregnancy,
          previous_reaction: data.previousReaction,
        },
        consent_given: data.consent_given,
        eligible: data.eligible,
        outcome: data.outcome,
        reason: data.reason,
      },
      {
        onSuccess: () => onClose(),
        onError: (errors) => {
          toast('Unable to save vaccination', {
            variant: 'error',
            description: Object.values(errors)[0] as string,
          });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Typography variant="subtitle2" sx={{ mb: 2 }}>
          {'Pre-vaccination screening'}
        </Typography>
        <Grid container spacing={1} sx={{ mb: 3 }}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="fever" label={'Fever'} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="allergy" label={'Allergy'} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="immunocompromised"
              label={'Immunocompromised'}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="pregnancy" label={'Pregnancy'} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="previousReaction"
              label={'Previous vaccine reaction'}
            />
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="eligible" label={'Eligible'} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox
              control={control}
              name="consent_given"
              label={'Consent given'}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="outcome"
              label={'Screening outcome'}
              options={[
                { value: 'eligible', label: 'Eligible' },
                { value: 'deferred', label: 'Deferred' },
                { value: 'referred', label: 'Referred' },
              ]}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="reason" label={'Reason'} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" color="secondary" onClick={onClose}>
          {'Cancel'}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {'Save'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ScreeningForm;
