import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Lock, Login as LoginIcon, Mail } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  InputAdornment,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import clinicLogo from '@/assets/logo-standalone-no-bg.png';
import Checkbox from '@/components/forms/checkbox';
import Input from '@/components/forms/input';

type Props = {
  status?: string;
  canResetPassword: boolean;
};

type LoginFormData = {
  email: string;
  password: string;
  remember: boolean;
};

const Login = ({ status, canResetPassword }: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError, setValue } = useForm<LoginFormData>({
    defaultValues: { email: '', password: '', remember: false },
  });

  const onSubmit = handleSubmit((data) => {
    router.post(route('login'), data, {
      onStart: () => setIsProcessing(true),
      onError: (errors) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<LoginFormData>, { type: 'server', message });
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
      <Head title="Log in" />
      <Stack spacing={2} sx={{ alignItems: 'stretch' }}>
        <Stack spacing={1} sx={{ alignItems: 'center' }}>
          <Box
            component="img"
            src={clinicLogo}
            alt="Hospital logo"
            sx={{
              width: 150,
              height: 150,
              objectFit: 'contain',
              borderRadius: 2,
            }}
          />
          <Typography variant="h5">Welcome</Typography>
        </Stack>
        {status && <Alert severity="info">{status}</Alert>}
        <Box component="form" onSubmit={onSubmit} noValidate>
          <Stack spacing={2.5}>
            <Input
              control={control}
              name="email"
              type="email"
              label="Email"
              autoComplete="username"
              autoFocus
              placeholder="you@clinic.com"
              rules={{ required: 'This field is required' }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Mail sx={{ fontSize: 18 }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Input
              control={control}
              name="password"
              type="password"
              label="Password"
              autoComplete="current-password"
              placeholder="••••••••"
              rules={{ required: 'This field is required' }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock sx={{ fontSize: 18 }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Stack
              direction="row"
              sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Checkbox control={control} name="remember" label="Remember me" />
              {canResetPassword && (
                <MuiLink
                  component={Link as React.ElementType}
                  href={route('password.request')}
                  underline="hover"
                  variant="body2"
                >
                  Forgot password?
                </MuiLink>
              )}
            </Stack>
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={isProcessing}
              startIcon={<LoginIcon sx={{ fontSize: 18 }} />}
            >
              {isProcessing ? 'Signing in...' : 'Sign in'}
            </Button>
          </Stack>
        </Box>
      </Stack>
    </>
  );
};

export default Login;
