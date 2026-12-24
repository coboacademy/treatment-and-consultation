import { router } from '@inertiajs/react';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Select from '@/components/forms/select';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { getDoseDetails } from './dose-details';

type NotAdministeredFormData = {
  reason: string;
  note: string;
};

type Props = {
  order: IMedicationOrder;
  administration: IMedicationAdministration;
  visitId: number;
  variant: 'missed' | 'refused';
};

const MISSED_REASONS = [
  { value: 'Patient absent', label: 'Patient absent' },
  { value: 'Patient unavailable', label: 'Patient unavailable' },
  { value: 'Medication unavailable', label: 'Medication unavailable' },
  { value: 'Patient condition', label: 'Patient condition' },
  { value: 'Other', label: 'Other' },
];

const REFUSED_REASONS = [
  { value: 'Patient declined', label: 'Patient declined' },
  {
    value: 'Patient reported no pain/symptoms',
    label: 'Patient reported no pain/symptoms',
  },
  { value: 'Side effects concerns', label: 'Side effects concerns' },
  { value: 'Patient taking alternative', label: 'Patient taking alternative' },
  { value: 'Other', label: 'Other' },
];

const NotAdministeredDialog = ({
  order,
  administration,
  visitId,
  variant,
}: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const isMissed = variant === 'missed';
  const tone = isMissed ? 'warning' : 'info';
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NotAdministeredFormData>({
    defaultValues: { reason: '', note: '' },
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route(isMissed ? 'visits.doses.missed' : 'visits.doses.refused', [
        visitId,
        administration.id,
      ]),
      {
        reason: data.reason,
        note: data.note || null,
      },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) =>
          setServerErrors(errors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {errors.root?.message && (
            <Alert severity="error">{errors.root.message}</Alert>
          )}
          <Box
            sx={{
              p: 2,
              borderRadius: 1,
              bgcolor: (theme) => theme.alpha(theme.palette[tone].main, 0.08),
              border: 1,
              borderColor: `${tone}.light`,
            }}
          >
            <Box
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: 'text.primary',
                mb: 1,
              }}
            >
              Record as {variant}
            </Box>
            <Box
              sx={{
                fontSize: 13,
                color: 'text.secondary',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
              }}
            >
              {getDoseDetails(order, administration).map(({ label, value }) => (
                <Box key={label} sx={{ display: 'flex', gap: 0.5 }}>
                  <span>{label}:</span>
                  <strong>{value}</strong>
                </Box>
              ))}
            </Box>
          </Box>

          <Select
            label="Reason"
            control={control}
            name="reason"
            options={isMissed ? MISSED_REASONS : REFUSED_REASONS}
            rules={{ required: 'Select a reason' }}
          />

          <Textarea
            label="Notes (optional)"
            control={control}
            name="note"
            placeholder="Enter additional details"
            rows={2}
          />
        </Box>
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
          variant="outlined"
          color="error"
        >
          Confirm {isMissed ? 'Missed' : 'Refused'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default NotAdministeredDialog;
