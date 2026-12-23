import { Box, Button, DialogActions, DialogContent } from '@mui/material';
import { useForm } from 'react-hook-form';
import { router } from '@inertiajs/react';
import { useState } from 'react';

import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import { useToast } from '@/components/ui/toast';
import type { IMedicationOrder, IMedicationAdministration } from '@/interfaces';

type NotAdministeredFormData = {
  reason: string;
  note: string;
};
type Props = {
  order: IMedicationOrder;
  administration: IMedicationAdministration;
  visitId: number;
  variant: 'missed' | 'refused';
  onClose: () => void;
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
  onClose,
}: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const reasons = variant === 'missed' ? MISSED_REASONS : REFUSED_REASONS;
  const title = variant === 'missed' ? 'Record as missed' : 'Record as refused';
  const endpoint =
    variant === 'missed' ? 'visits.doses.missed' : 'visits.doses.refused';
  const tone = variant === 'missed' ? 'warning' : 'info';
  const { control, handleSubmit } = useForm<NotAdministeredFormData>({
    defaultValues: { reason: '', note: '' },
  });
  const medicineName = order.medicine?.name ?? 'Unknown';
  const scheduledTime = new Date(
    administration.scheduled_at,
  ).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    router.post(
      route(endpoint, [visitId, administration.id]),
      {
        reason: data.reason,
        note: data.note || null,
      },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (errors) => {
          const message = Object.values(errors)[0];
          toast(
            typeof message === 'string'
              ? message
              : `Unable to record this dose as ${variant}.`,
            { variant: 'error' },
          );
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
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
              {title}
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
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <span>Medicine:</span>
                <strong>{medicineName}</strong>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <span>Dose:</span>
                <strong>
                  {order.dosage} {order.unit}
                </strong>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <span>Route:</span>
                <strong>{order.route?.name}</strong>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <span>Scheduled:</span>
                <strong>{scheduledTime}</strong>
              </Box>
            </Box>
          </Box>

          <Select
            label="Reason"
            control={control}
            name="reason"
            options={reasons}
            rules={{
              required: 'Select a reason',
            }}
          />

          <Input
            label="Notes (optional)"
            control={control}
            name="note"
            placeholder="Enter additional details"
            multiline
            rows={2}
          />
        </Box>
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
          variant="outlined"
          color="error"
        >
          Confirm {variant === 'missed' ? 'Missed' : 'Refused'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default NotAdministeredDialog;
