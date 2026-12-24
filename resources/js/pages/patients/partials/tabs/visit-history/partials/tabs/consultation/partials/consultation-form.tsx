import { Grid, Typography } from '@mui/material';
import type { Control } from 'react-hook-form';

import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import type { IConsultationFormData } from '@/interfaces';

import {
  respiratorySymptoms,
  cardiovascularSymptoms,
  neurologicalSymptoms,
  musculoskeletalSymptoms,
  digestiveSymptoms,
  renalReproductiveSymptoms,
  skinSymptoms,
  eyeSymptoms,
  earSymptoms,
  noseSymptoms,
  throatSymptoms,
  psychologySymptoms,
} from '../consultation-template';
import ConsultationSection from './consultation-section';

type Props = {
  control: Control<IConsultationFormData>;
  invoiceLock?: string | null;
};

const ConsultationForm = ({ control, invoiceLock }: Props) => {
  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 2 }}>
        <NumberInput
          control={control}
          name="weight"
          label="Weight (kg)"
          placeholder="e.g. 65"
          slotProps={{ htmlInput: { min: 0 } }}
          rules={{ required: 'Required' }}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 10 }}>
        <Input
          control={control}
          name="chief_complaint"
          label="Chief complaint"
          placeholder="Describe the main complaint..."
          rules={{ required: 'This field is required' }}
        />
      </Grid>

      <ConsultationSection
        control={control}
        name="respiratory_system_symptoms"
        options={respiratorySymptoms}
        title="1. Respiratory system"
      />

      <ConsultationSection
        control={control}
        name="cardiovascular_symptoms"
        options={cardiovascularSymptoms}
        title="2. Cardiovascular"
      />

      <ConsultationSection
        control={control}
        name="neurological_symptoms"
        options={neurologicalSymptoms}
        title="3. Neurological"
      />

      <ConsultationSection
        control={control}
        name="musculoskeletal_symptoms"
        options={musculoskeletalSymptoms}
        title="4. Musculoskeletal"
      />

      <ConsultationSection
        control={control}
        name="digestive_symptoms"
        options={digestiveSymptoms}
        title="5. Digestive"
      />

      <ConsultationSection
        control={control}
        name="renal_reproductive_symptoms"
        options={renalReproductiveSymptoms}
        title="6. Renal / Reproductive"
      />

      <ConsultationSection
        control={control}
        name="skin_symptoms"
        options={skinSymptoms}
        title="7. Skin"
      />

      <Grid size={12}>
        <Typography
          variant="subtitle1"
          sx={{ fontWeight: 600, color: 'text.primary' }}
        >
          8. EYES / EARS / THROAT / MOUTH
        </Typography>
      </Grid>

      <ConsultationSection
        control={control}
        name="eye_symptoms"
        options={eyeSymptoms}
        title="EYE"
      />

      <ConsultationSection
        control={control}
        name="ear_symptoms"
        options={earSymptoms}
        title="EAR"
      />

      <ConsultationSection
        control={control}
        name="nose_symptoms"
        options={noseSymptoms}
        title="NOSE"
      />

      <ConsultationSection
        control={control}
        name="throat_symptoms"
        options={throatSymptoms}
        title="THROAT"
      />

      <ConsultationSection
        control={control}
        name="psychology_symptoms"
        options={psychologySymptoms}
        title="PSYCHOLOGY"
      />

      <Grid size={12}>
        <Input
          control={control}
          name="diagnosis"
          label="Diagnosis"
          placeholder="Enter diagnosis"
          rules={{ required: 'Diagnosis is required' }}
        />
      </Grid>

      <Grid size={12}>
        <Textarea
          control={control}
          name="note"
          label="Notes"
          placeholder="Additional notes..."
          minRows={4}
        />
      </Grid>

      <Grid size={{ xs: 12, md: invoiceLock ? 6 : 2 }}>
        <NumberInput
          control={control}
          name="fee"
          disabled={!!invoiceLock}
          helperText={invoiceLock}
          label="Fee ($)"
          placeholder="0.00"
          slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
        />
      </Grid>
    </Grid>
  );
};

export default ConsultationForm;
