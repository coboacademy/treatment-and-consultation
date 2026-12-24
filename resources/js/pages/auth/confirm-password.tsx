import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import PasswordInput from '@/components/forms/password';

type ConfirmPasswordFormData = {
  password: string;
};

const ConfirmPassword = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError, setValue } =
    useForm<ConfirmPasswordFormData>({ defaultValues: { password: '' } });

  const onSubmit = handleSubmit((data) => {
    router.post(route('password.confirm'), data, {
      onStart: () => setIsProcessing(true),
      onError: (errors) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<ConfirmPasswordFormData>, { type: 'server', message });
        });
      },
      onFinish: () => {
        setIsProcessing(false);
        setValue('password', '');
      },
    });
  });

  return (
    <>
      <Head title="Confirm Password" />
      <Stack spacing={3}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          This is a secure area of the application. Please confirm your password
          before continuing.
        </Typography>
        <Box component="form" onSubmit={onSubmit} noValidate>
          <Stack spacing={2}>
            <PasswordInput
              control={control}
              name="password"
              label="Password"
              autoComplete="current-password"
              autoFocus
              rules={{ required: 'This field is required' }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={isProcessing}
              sx={{ alignSelf: 'flex-end' }}
            >
              Confirm
            </Button>
          </Stack>
        </Box>
      </Stack>
    </>
  );
};

export default ConfirmPassword;
