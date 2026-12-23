import { Box, Button, DialogActions, DialogContent } from '@mui/material';
import { useForm } from 'react-hook-form';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { VerifiedUser } from '@mui/icons-material';

import Input from '@/components/forms/input';
import { useToast } from '@/components/ui/toast';
import type { IMedicationOrder, IMedicationAdministration } from '@/interfaces';

type AdministerFormData = {
  note: string;
};
type Props = {
  order: IMedicationOrder;
  administration: IMedicationAdministration;
  visitId: number;
  onClose: () => void;
};
const AdministerDialog = ({
  order,
  administration,
  visitId,
  onClose,
}: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const { control, handleSubmit } = useForm<AdministerFormData>({
    defaultValues: { note: '' },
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
      route('visits.doses.administer', [visitId, administration.id]),
      {
        ...data,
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
              : 'Unable to record medication administration.',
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
              bgcolor: (theme) => theme.alpha(theme.palette.success.main, 0.08),
              border: (theme) => `1px solid ${theme.palette.success.light}`,
            }}
          >
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}
            >
              <VerifiedUser sx={{ fontSize: 16, color: 'success.main' }} />
              <Box
                sx={{ fontSize: 13, fontWeight: 600, color: 'success.dark' }}
              >
                Verify medication administration
              </Box>
            </Box>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 0.75,
                fontSize: 13,
                color: 'text.primary',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ color: 'success.main' }}>&#10003;</Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <span>Medicine:</span>
                  <strong>{medicineName}</strong>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ color: 'success.main' }}>&#10003;</Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <span>Dose:</span>
                  <strong>
                    {order.dosage} {order.unit}
                  </strong>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ color: 'success.main' }}>&#10003;</Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <span>Route:</span>
                  <strong>{order.route?.name}</strong>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ color: 'success.main' }}>&#10003;</Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <span>Scheduled:</span>
                  <strong>{scheduledTime}</strong>
                </Box>
              </Box>
            </Box>
          </Box>

          <Input
            label="Notes (optional)"
            control={control}
            name="note"
            placeholder="Enter administration notes"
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
        <Button type="submit" disabled={isProcessing} variant="contained">
          Confirm and administer
        </Button>
      </DialogActions>
    </Box>
  );
};

export default AdministerDialog;
