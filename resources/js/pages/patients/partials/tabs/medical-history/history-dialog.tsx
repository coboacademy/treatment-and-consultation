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
import { useForm } from 'react-hook-form';

import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { setServerErrors } from '@/utils/server-errors';

import {
  getHistoryLabel,
  getSectionFields,
  HISTORY_SECTIONS,
  type HistoryFormData,
  type HistoryRecord,
  type Section,
} from './types';

type Props = {
  patientId: number;
  section: Section;
  record?: HistoryRecord;
  suggestions: string[];
};

const REQUIRED = { required: 'This field is required' };

const getOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: getHistoryLabel(value) }));

const SEVERITY_OPTIONS = getOptions(['mild', 'moderate', 'severe', 'critical']);

const SOURCE_OPTIONS = getOptions(['external', 'reported', 'clinic']);

const getDefaultHistoryValues = (
  section: Section,
  record?: HistoryRecord,
): HistoryFormData => ({
  name: record?.name ?? '',
  date: record?.date ?? '',
  status: record?.status ?? HISTORY_SECTIONS[section].statuses[0],
  severity: record?.severity ?? '',
  clinician: record?.clinician ?? '',
  source: record?.source ?? 'external',
  notes: record?.notes ?? '',
});

const HistoryDialog = ({ patientId, section, record, suggestions }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<HistoryFormData>({
    defaultValues: getDefaultHistoryValues(section, record),
  });
  const {
    nameLabel,
    dateLabel,
    clinicianLabel,
    hasSeverity,
    hasClinician,
    requiresDate,
  } = getSectionFields(section);

  const onSubmit = handleSubmit((data) => {
    const payload = { ...data, section };
    const visitOptions = {
      preserveScroll: true,
      preserveState: true,
      only: ['medicalHistory', 'activeAllergies', 'errors', 'flash'],
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (serverErrors: Record<string, string>) =>
        setServerErrors(serverErrors, data, setError),
      onFinish: () => setIsProcessing(false),
    };

    if (record) {
      router.put(
        route('patients.medical-history.update', [patientId, record.id]),
        payload,
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.medical-history.store', patientId),
      payload,
      visitOptions,
    );
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={12}>
            <Input
              control={control}
              name="name"
              label={nameLabel}
              rules={REQUIRED}
              slotProps={{
                htmlInput: { maxLength: 255, list: 'history-suggestions' },
              }}
            />
            <datalist id="history-suggestions">
              {suggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DateInput
              control={control}
              name="date"
              label={dateLabel}
              valueFormat="YYYY-MM-DD"
              rules={requiresDate ? REQUIRED : undefined}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Select
              control={control}
              name="status"
              label="Status"
              rules={REQUIRED}
              options={getOptions(HISTORY_SECTIONS[section].statuses)}
            />
          </Grid>
          {hasSeverity && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Select
                control={control}
                name="severity"
                clearable
                label="Severity"
                options={SEVERITY_OPTIONS}
              />
            </Grid>
          )}
          {hasClinician && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Input
                control={control}
                name="clinician"
                label={clinicianLabel}
                slotProps={{ htmlInput: { maxLength: 255 } }}
              />
            </Grid>
          )}
          <Grid size={12}>
            <Select
              control={control}
              name="source"
              label="Source"
              rules={REQUIRED}
              options={SOURCE_OPTIONS}
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="notes"
              label="Clinical Notes"
              slotProps={{ htmlInput: { maxLength: 5000 } }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={closeModal}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {record ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default HistoryDialog;
