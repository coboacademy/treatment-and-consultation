import { useRef, type SubmitEvent } from 'react';
import { useForm } from '@inertiajs/react';

import PasswordField from './password-field';
import ProfileSection from './profile-section';

const UpdatePasswordForm = () => {
  const passwordInput = useRef<HTMLInputElement>(null);
  const currentPasswordInput = useRef<HTMLInputElement>(null);
  const { data, setData, errors, put, reset, processing } = useForm({
    current_password: '',
    password: '',
    password_confirmation: '',
  });

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    put(route('password.update'), {
      preserveScroll: true,
      onSuccess: () => reset(),
      onError: (formErrors) => {
        if (formErrors.current_password) {
          currentPasswordInput.current?.focus();

          return;
        }

        passwordInput.current?.focus();
      },
    });
  };

  return (
    <ProfileSection
      title="Password"
      description="Use a long password that you do not use anywhere else."
      submitLabel="Update Password"
      isProcessing={processing}
      onSubmit={handleSubmit}
    >
      <PasswordField
        id="current_password"
        label="Current Password"
        inputRef={currentPasswordInput}
        value={data.current_password}
        onChange={(event) => setData('current_password', event.target.value)}
        required
        autoComplete="current-password"
        error={Boolean(errors.current_password)}
        helperText={errors.current_password}
      />
      <PasswordField
        id="password"
        label="New Password"
        inputRef={passwordInput}
        value={data.password}
        onChange={(event) => setData('password', event.target.value)}
        required
        autoComplete="new-password"
        error={Boolean(errors.password)}
        helperText={errors.password ?? 'At least 8 characters'}
      />
      <PasswordField
        id="password_confirmation"
        label="Confirm New Password"
        value={data.password_confirmation}
        onChange={(event) =>
          setData('password_confirmation', event.target.value)
        }
        required
        autoComplete="new-password"
        error={Boolean(errors.password_confirmation)}
        helperText={errors.password_confirmation}
      />
    </ProfileSection>
  );
};

export default UpdatePasswordForm;
