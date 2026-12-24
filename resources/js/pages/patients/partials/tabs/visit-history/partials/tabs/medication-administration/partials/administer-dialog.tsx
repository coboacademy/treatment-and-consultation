import { router } from '@inertiajs/react';
import { VerifiedUser } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { getDoseDetails } from './dose-details';

type AdministerFormData = {
  note: string;
};

type Props = {
  order: IMedicationOrder;
  administration: IMedicationAdministration;
  visitId: number;
};

const AdministerDialog = ({
  order,
  administration,
  visitId,
}: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AdministerFormData>({
    defaultValues: { note: '' },
  });

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('visits.doses.administer', [visitId, administration.id]),
      { ...data },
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
              bgcolor: (theme) => theme.alpha(theme.palette.success.main, 0.08),
              border: 1,
              borderColor: 'success.light',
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
              {getDoseDetails(order, administration).map(({ label, value }) => (
                <Box
                  key={label}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                >
                  <Box sx={{ color: 'success.main' }}>&#10003;</Box>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <span>{label}:</span>
                    <strong>{value}</strong>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          <Textarea
            label="Notes (optional)"
            control={control}
            name="note"
            placeholder="Enter administration notes"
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
        <Button type="submit" disabled={isProcessing} variant="contained">
          Confirm and administer
        </Button>
      </DialogActions>
    </Box>
  );
};

export default AdministerDialog;
