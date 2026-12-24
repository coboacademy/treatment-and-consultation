import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
} from '@mui/material';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';

import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import DateInput from '@/components/forms/date';
import Textarea from '@/components/forms/textarea';
import type {
  IPatientVaccination,
  IPatientVaccinationFormData,
  IVaccineOption,
} from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  vaccines: IVaccineOption[];
  vaccination?: IPatientVaccination;
  onClose: () => void;
};

const getDefaultVaccinationValues = (
  vaccination?: IPatientVaccination,
): IPatientVaccinationFormData => ({
  vaccine_id: vaccination?.vaccine?.id ?? null,
  dose_number: vaccination?.dose_number ?? null,
  administered_date: vaccination?.administered_date
    ? new Date(vaccination.administered_date).toISOString().split('T')[0]
    : dayjs().format('YYYY-MM-DD'),
  notes: vaccination?.notes ?? '',
});

const VaccinationForm = ({
  patientId,
  vaccines,
  vaccination,
  onClose,
}: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<IPatientVaccinationFormData>({
    defaultValues: getDefaultVaccinationValues(vaccination),
  });

  const handleVaccineChange = (vaccineId: number) => {
    const selected = vaccines.find(({ id }) => id === vaccineId);

    if (vaccination || !selected) {
      return;
    }

    setValue('dose_number', selected.next_dose_number ?? 1);
  };

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => onClose(),
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (vaccination) {
      router.put(
        route('patients.vaccinations.update', [patientId, vaccination.id]),
        { ...data },
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.vaccinations.store', patientId),
      { ...data },
      visitOptions,
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="vaccine_id"
              label="Vaccine"
              options={vaccines.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              onChange={(event) =>
                handleVaccineChange(Number(event.target.value))
              }
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="dose_number"
              label="Dose number"
              type="number"
              placeholder="e.g. 1"
              rules={{
                required: 'This field is required',
                validate: (value, form) => {
                  const vaccine = vaccines.find(
                    (v) => v.id === form.vaccine_id,
                  );

                  if (!vaccine || value === null) {
                    return true;
                  }

                  const dose = Number(value);
                  const isSameVaccine = vaccination?.vaccine?.id === vaccine.id;
                  const isHighestSelf =
                    isSameVaccine &&
                    vaccination !== undefined &&
                    vaccination.dose_number >= vaccine.doses_completed;
                  const highestDose = isHighestSelf
                    ? vaccination.dose_number - 1
                    : vaccine.doses_completed;

                  if (dose <= highestDose) {
                    return `Dose must be higher than ${highestDose}`;
                  }

                  if (vaccine.total_doses > 0 && dose > vaccine.total_doses) {
                    return `Dose cannot exceed ${vaccine.total_doses}`;
                  }

                  return true;
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="administered_date"
              label="Date administered"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Textarea control={control} name="notes" label="Notes" />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={onClose}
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
          {vaccination ? 'Save' : 'Record'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default VaccinationForm;
