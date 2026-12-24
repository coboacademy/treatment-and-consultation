import { router } from '@inertiajs/react';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { IBillingReasonFormData } from '@/interfaces';
import { setServerErrors } from '@/utils/server-errors';

import { BILLING_RELOAD_PROPS } from './billing-options';

type Props = {
  method: 'patch' | 'post';
  url: string;
  description: string;
  submitLabel: string;
};

const ReasonForm = ({ method, url, description, submitLabel }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IBillingReasonFormData>({ defaultValues: { reason: '' } });

  const onSubmit = handleSubmit((data) => {
    router[method](
      url,
      { ...data },
      {
        preserveScroll: true,
        preserveState: true,
        only: BILLING_RELOAD_PROPS,
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (serverErrors) => setServerErrors(serverErrors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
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
        <Typography sx={{ mb: 3 }}>{description}</Typography>
        <Textarea
          control={control}
          name="reason"
          label="Reason"
          rules={{
            required: 'Enter a reason',
            validate: (value) => !!value.trim() || 'Enter a reason',
          }}
          slotProps={{ htmlInput: { maxLength: 255 } }}
        />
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
          color="error"
        >
          {submitLabel}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ReasonForm;
