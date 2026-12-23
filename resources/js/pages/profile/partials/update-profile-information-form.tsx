import type { SubmitEvent } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { Alert, Button, TextField } from '@mui/material';

import ProfileSection from './profile-section';

type Props = {
  mustVerifyEmail: boolean;
  status?: string;
};

const UpdateProfileInformationForm = ({ mustVerifyEmail, status }: Props) => {
  const { user } = usePage().props.auth;
  const { data, setData, patch, errors, processing } = useForm({
    name: user?.name ?? '',
    email: user?.email ?? '',
  });
  const isEmailUnverified = mustVerifyEmail && user?.email_verified_at === null;
  const isVerificationLinkSent = status === 'verification-link-sent';

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    patch(route('profile.update'), { preserveScroll: true });
  };

  return (
    <ProfileSection
      title="Profile Information"
      description="Your name and the email address you use to log in."
      submitLabel="Save"
      isProcessing={processing}
      onSubmit={handleSubmit}
    >
      <TextField
        id="name"
        label="Name"
        variant="standard"
        value={data.name}
        onChange={(event) => setData('name', event.target.value)}
        required
        autoComplete="name"
        fullWidth
        error={Boolean(errors.name)}
        helperText={errors.name}
      />
      <TextField
        id="email"
        type="email"
        label="Email"
        variant="standard"
        value={data.email}
        onChange={(event) => setData('email', event.target.value)}
        required
        autoComplete="username"
        fullWidth
        error={Boolean(errors.email)}
        helperText={errors.email}
      />
      {isEmailUnverified && !isVerificationLinkSent && (
        <Alert
          severity="warning"
          action={
            <Button
              component={Link as React.ElementType}
              href={route('verification.send')}
              method="post"
              as="button"
              type="button"
              color="inherit"
              size="small"
            >
              Resend email
            </Button>
          }
        >
          Your email address is not verified.
        </Alert>
      )}
      {isEmailUnverified && isVerificationLinkSent && (
        <Alert severity="success">
          A new verification link has been sent to your email address.
        </Alert>
      )}
    </ProfileSection>
  );
};

export default UpdateProfileInformationForm;
