import { Box, Button, DialogActions, DialogContent, Grid, Typography } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Checkbox from '@/components/form/checkbox';
import Select from '@/components/form/select';
import Textarea from '@/components/form/textarea';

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
  const { t } = useTranslation();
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
      toast(t('patients.vaccination.saveError'), {
        variant: 'error',
        description: t('patients.vaccination.selectVaccineFirst'),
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
          toast(t('patients.vaccination.saveError'), {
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
          {t('patients.vaccination.screeningQuestions')}
        </Typography>
        <Grid container spacing={1} sx={{ mb: 3 }}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="fever" label={t('patients.vaccination.fever')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="allergy" label={t('patients.vaccination.allergy')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="immunocompromised" label={t('patients.vaccination.immunocompromised')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="pregnancy" label={t('patients.vaccination.pregnancy')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="previousReaction" label={t('patients.vaccination.previousReaction')} />
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="eligible" label={t('patients.vaccination.eligible')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Checkbox control={control} name="consent_given" label={t('patients.vaccination.consentGiven')} />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="outcome"
              label={t('patients.vaccination.screeningOutcome')}
              options={[
                { value: 'eligible', label: t('patients.vaccination.outcomeEligible') },
                { value: 'deferred', label: t('patients.vaccination.outcomeDeferred') },
                { value: 'referred', label: t('patients.vaccination.outcomeReferred') },
              ]}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="reason" label={t('patients.vaccination.reason')} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ScreeningForm;
