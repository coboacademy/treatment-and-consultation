import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Alert, Box, Button, Stack } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import PasswordInput from '@/components/forms/password';

type Props = {
  token: string;
  email: string;
};

type ResetPasswordFormData = {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
};

const ResetPassword = ({ token, email }: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    defaultValues: { token, email, password: '', password_confirmation: '' },
  });

  const onSubmit = handleSubmit((data) => {
    router.post(route('password.store'), data, {
      onStart: () => setIsProcessing(true),
      onError: (messages) => {
        Object.entries(messages).forEach(([field, message]) => {
          setError(field as Path<ResetPasswordFormData>, { type: 'server', message });
        });
      },
      onFinish: () => {
        setIsProcessing(false);
        setValue('password', '');
        setValue('password_confirmation', '');
      },
    });
  });

  return (
    <>
      <Head title="Reset Password" />
      <Box component="form" onSubmit={onSubmit} noValidate>
        <Stack spacing={2}>
          {errors.token?.message && (
            <Alert severity="error">{errors.token.message}</Alert>
          )}
          <Input
            control={control}
            name="email"
            type="email"
            label="Email"
            autoComplete="username"
            rules={{ required: 'This field is required' }}
          />
          <PasswordInput
            control={control}
            name="password"
            label="Password"
            autoComplete="new-password"
            autoFocus
            rules={{ required: 'This field is required' }}
          />
          <PasswordInput
            control={control}
            name="password_confirmation"
            label="Confirm Password"
            autoComplete="new-password"
            rules={{ required: 'This field is required' }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={isProcessing}
            sx={{ alignSelf: 'flex-end' }}
          >
            Reset Password
          </Button>
        </Stack>
      </Box>
    </>
  );
};

export default ResetPassword;
