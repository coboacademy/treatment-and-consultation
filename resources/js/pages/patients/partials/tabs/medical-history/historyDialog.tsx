import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Close } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import {
  ADD_LABELS,
  EDIT_LABELS,
  FIELD_LABELS,
  STATUS_LABELS,
  statuses,
  type HistoryRecord,
  type Section,
} from './types';
type Props = {
  patientId: number;
  section: Section;
  record?: HistoryRecord;
  readOnly: boolean;
  suggestions: string[];
  onClose: () => void;
};
type FormData = {
  name: string;
  date: string;
  status: string;
  severity: string;
  clinician: string;
  source: string;
  notes: string;
};
const HistoryDialog = ({
  patientId,
  section,
  record,
  readOnly,
  suggestions,
  onClose,
}: Props) => {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { control, handleSubmit } = useForm<FormData>({
    defaultValues: {
      name: record?.name ?? '',
      date: record?.date ?? '',
      status: record?.status ?? statuses[section][0],
      severity: record?.severity ?? '',
      clinician: record?.clinician ?? '',
      source: record?.source ?? 'external',
      notes: record?.notes ?? '',
    },
  });
  const required = { required: 'This field is required' };
  const options = (values: readonly string[]) =>
    values.map((value) => ({ value, label: STATUS_LABELS[value] ?? value }));
  const hasSeverity = section === 'conditions' || section === 'allergies';
  const hasClinician = section !== 'family' && section !== 'social';
  const requiresDate = section === 'conditions' || section === 'vaccinations';
  const nameLabel = FIELD_LABELS[section];
  const dateLabel = section === 'conditions' ? 'Diagnosis Date' : 'Date';
  const clinicianLabel =
    section === 'conditions' ? 'Diagnosed By' : 'Clinician';
  const submit = (values: FormData) => {
    if (saving || readOnly) return;
    setSaving(true);
    setError('');
    const url = `/patients/${patientId}/medical-history`;
    const data = { ...values, section };
    const config = {
      preserveScroll: true,
      preserveState: true,
      only: ['medicalHistory', 'activeAllergies', 'errors', 'flash'],
      onSuccess: onClose,
      onError: (errors: Record<string, string>) =>
        setError(Object.values(errors)[0]),
      onFinish: () => setSaving(false),
    };
    if (record) router.put(`${url}/${record.id}`, data, config);
    else router.post(url, data, config);
  };
  const title = readOnly
    ? 'View Details'
    : record
      ? EDIT_LABELS[section]
      : ADD_LABELS[section];
  const pair = {
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))' },
    gap: 2.5,
  };
  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      aria-labelledby="history-dialog-title"
      onClose={saving ? undefined : onClose}
      slotProps={{
        paper: {
          sx: {
            borderRadius: '10px',
            m: 2,
            maxWidth: 580,
            width: 'calc(100% - 32px)',
          },
        },
      }}
    >
      <DialogTitle
        id="history-dialog-title"
        sx={{
          fontSize: 17,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {title}
        <IconButton
          size="small"
          onClick={onClose}
          disabled={saving}
          aria-label="Close"
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {readOnly && record ? (
          <Box component="dl" sx={{ ...pair, my: 1, overflowWrap: 'anywhere' }}>
            {[
              [nameLabel, record.name],
              [dateLabel, record.date],
              ['Status', STATUS_LABELS[record.status] ?? record.status],
              [
                'Severity',
                record.severity &&
                  (STATUS_LABELS[record.severity] ?? record.severity),
              ],
              [clinicianLabel, record.clinician],
              ['Source', STATUS_LABELS[record.source] ?? record.source],
              ['Clinical Notes', record.notes],
            ].map(
              ([label, value]) =>
                value && (
                  <Box
                    key={label}
                    sx={{
                      gridColumn:
                        label === nameLabel || label === 'Clinical Notes'
                          ? '1 / -1'
                          : 'auto',
                    }}
                  >
                    <Typography
                      component="dt"
                      variant="caption"
                      color="text.secondary"
                    >
                      {label}
                    </Typography>
                    <Typography
                      component="dd"
                      variant="body2"
                      sx={{ whiteSpace: 'pre-wrap' }}
                    >
                      {value}
                    </Typography>
                  </Box>
                ),
            )}
          </Box>
        ) : (
          <Stack
            component="form"
            id="history-entry"
            noValidate
            onSubmit={handleSubmit(submit)}
            sx={{ gap: 2.5, py: 1 }}
          >
            {error && <Alert severity="error">{error}</Alert>}
            <Input
              control={control}
              name="name"
              label={nameLabel}
              rules={required}
              variant="outlined"
              slotProps={{
                htmlInput: { maxLength: 255, list: 'history-suggestions' },
              }}
            />
            <datalist id="history-suggestions">
              {suggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <Box sx={pair}>
              <Input
                control={control}
                name="date"
                variant="outlined"
                label={dateLabel}
                rules={requiresDate ? required : undefined}
                slotProps={{
                  htmlInput: { type: 'date' },
                  inputLabel: { shrink: true },
                }}
              />
              <Select
                control={control}
                name="status"
                variant="outlined"
                label="Status"
                rules={required}
                options={options(statuses[section])}
              />
              {hasSeverity && (
                <Select
                  control={control}
                  name="severity"
                  variant="outlined"
                  clearable
                  label="Severity"
                  options={options(['mild', 'moderate', 'severe', 'critical'])}
                />
              )}
              {hasClinician && (
                <Input
                  control={control}
                  name="clinician"
                  variant="outlined"
                  label={clinicianLabel}
                  slotProps={{ htmlInput: { maxLength: 255 } }}
                />
              )}
            </Box>
            <Select
              control={control}
              name="source"
              variant="outlined"
              label="Source"
              rules={required}
              options={options(['external', 'reported', 'clinic'])}
            />
            <Input
              control={control}
              name="notes"
              variant="outlined"
              label="Clinical Notes"
              multiline
              rows={4}
              slotProps={{ htmlInput: { maxLength: 5000 } }}
            />
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button
          color="inherit"
          variant="outlined"
          disabled={saving}
          onClick={onClose}
        >
          {readOnly ? 'Close' : 'Cancel'}
        </Button>
        {!readOnly && (
          <Button
            variant="contained"
            disableElevation
            disabled={saving}
            type="submit"
            form="history-entry"
            sx={{ bgcolor: '#006963', '&:hover': { bgcolor: '#005650' } }}
          >
            {section === 'conditions' ? 'Save Condition' : 'Save'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
export default HistoryDialog;
