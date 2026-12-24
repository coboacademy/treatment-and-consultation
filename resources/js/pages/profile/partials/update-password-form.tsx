import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useForm, type Path } from 'react-hook-form';

import PasswordInput from '@/components/forms/password';

import ProfileSection from './profile-section';

type PasswordFormData = {
  current_password: string;
  password: string;
  password_confirmation: string;
};

const UpdatePasswordForm = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, reset, setError } = useForm<PasswordFormData>({
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  });

  const onSubmit = handleSubmit((data) => {
    router.put(route('password.update'), data, {
      preserveScroll: true,
      onStart: () => setIsProcessing(true),
      onSuccess: () => reset(),
      onError: (errors) => {
        Object.entries(errors).forEach(([field, message], index) => {
          setError(
            field as Path<PasswordFormData>,
            { type: 'server', message },
            { shouldFocus: index === 0 },
          );
        });
      },
      onFinish: () => setIsProcessing(false),
    });
  });

  return (
    <ProfileSection
      title="Password"
      description="Use a long password that you do not use anywhere else."
      submitLabel="Update Password"
      isProcessing={isProcessing}
      onSubmit={onSubmit}
    >
      <PasswordInput
        control={control}
        name="current_password"
        label="Current Password"
        autoComplete="current-password"
        rules={{ required: 'This field is required' }}
      />
      <PasswordInput
        control={control}
        name="password"
        label="New Password"
        autoComplete="new-password"
        helperText="At least 8 characters"
        rules={{ required: 'This field is required' }}
      />
      <PasswordInput
        control={control}
        name="password_confirmation"
        label="Confirm New Password"
        autoComplete="new-password"
        rules={{ required: 'This field is required' }}
      />
    </ProfileSection>
  );
};

export default UpdatePasswordForm;
