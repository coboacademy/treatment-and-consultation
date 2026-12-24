import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';

type Props = {
  status?: string;
};

type ForgotPasswordFormData = {
  email: string;
};

const ForgotPassword = ({ status }: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<ForgotPasswordFormData>({
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit((data) => {
    router.post(route('password.email'), data, {
      onStart: () => setIsProcessing(true),
      onError: (errors) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<ForgotPasswordFormData>, { type: 'server', message });
        });
      },
      onFinish: () => setIsProcessing(false),
    });
  });

  return (
    <>
      <Head title="Forgot Password" />
      <Stack spacing={3}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Forgot your password? No problem. Just let us know your email address
          and we will email you a password reset link that will allow you to
          choose a new one.
        </Typography>
        {status && <Alert severity="success">{status}</Alert>}
        <Box component="form" onSubmit={onSubmit} noValidate>
          <Stack spacing={2}>
            <Input
              control={control}
              name="email"
              type="email"
              label="Email"
              autoComplete="username"
              autoFocus
              rules={{ required: 'This field is required' }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={isProcessing}
              sx={{ alignSelf: 'flex-end' }}
            >
              Email Password Reset Link
            </Button>
          </Stack>
        </Box>
      </Stack>
    </>
  );
};

export default ForgotPassword;
