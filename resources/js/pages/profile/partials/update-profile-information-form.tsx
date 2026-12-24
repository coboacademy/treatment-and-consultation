import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Alert, Button } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';

import ProfileSection from './profile-section';

type Props = {
  mustVerifyEmail: boolean;
  status?: string;
};

type ProfileFormData = {
  name: string;
  email: string;
};

const UpdateProfileInformationForm = ({ mustVerifyEmail, status }: Props) => {
  const { user } = usePage().props.auth;
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<ProfileFormData>({
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '' },
  });
  const isEmailUnverified = mustVerifyEmail && user?.email_verified_at === null;
  const isVerificationLinkSent = status === 'verification-link-sent';

  const onSubmit = handleSubmit(({ name }) => {
    router.patch(route('profile.update'), { name }, {
      preserveScroll: true,
      onStart: () => setIsProcessing(true),
      onError: (errors) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<ProfileFormData>, { type: 'server', message });
        });
      },
      onFinish: () => setIsProcessing(false),
    });
  });

  return (
    <ProfileSection
      title="Profile Information"
      description="Your name and the email address you use to log in."
      submitLabel="Save"
      isProcessing={isProcessing}
      onSubmit={onSubmit}
    >
      <Input
        control={control}
        name="name"
        label="Name"
        autoComplete="name"
        rules={{ required: 'This field is required' }}
      />
      <Input
        control={control}
        name="email"
        type="email"
        label="Email"
        slotProps={{ htmlInput: { readOnly: true } }}
        helperText="Contact an administrator to change your email address."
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
