import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import MultiAutocomplete from '@/components/forms/multi-autocomplete';
import { useModal } from '@/components/ui/modal';
import type {
  IUserAccount,
  IUserAccountFormData,
  IUserRole,
} from '@/interfaces';

type Props = {
  /** When set, only the roles can be changed: people edit their own profile. */
  user?: IUserAccount;
  roles: IUserRole[];
};

const getDefaultUserValues = (user?: IUserAccount): IUserAccountFormData => ({
  name: user?.name ?? '',
  email: user?.email ?? '',
  password: '',
  password_confirmation: '',
  roles: user?.roles.map((role) => role.id) ?? [],
});

const UserForm = ({ user, roles }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<IUserAccountFormData>({
    defaultValues: getDefaultUserValues(user),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<IUserAccountFormData>, {
            type: 'server',
            message,
          });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (user) {
      router.put(
        route('settings.users.update', user.id),
        { roles: data.roles },
        visitOptions,
      );

      return;
    }

    router.post(route('settings.users.store'), { ...data }, visitOptions);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          {!user && (
            <>
              <Grid size={12}>
                <Input
                  control={control}
                  name="name"
                  label="Name"
                  placeholder="Enter name"
                  autoComplete="off"
                  rules={{ required: 'This field is required' }}
                />
              </Grid>
              <Grid size={12}>
                <Input
                  control={control}
                  name="email"
                  slotProps={{ htmlInput: { type: 'email' } }}
                  label="Email"
                  placeholder="Enter email"
                  autoComplete="off"
                  rules={{ required: 'This field is required' }}
                />
              </Grid>
              <Grid size={12}>
                <Input
                  control={control}
                  name="password"
                  slotProps={{ htmlInput: { type: 'password' } }}
                  label="Password"
                  autoComplete="new-password"
                  rules={{ required: 'This field is required' }}
                />
              </Grid>
              <Grid size={12}>
                <Input
                  control={control}
                  name="password_confirmation"
                  slotProps={{ htmlInput: { type: 'password' } }}
                  label="Confirm Password"
                  autoComplete="new-password"
                  rules={{ required: 'This field is required' }}
                />
              </Grid>
            </>
          )}
          <Grid size={12}>
            <MultiAutocomplete
              control={control}
              name="roles"
              label="Roles"
              placeholder="Select roles"
              options={roles.map((role) => ({
                label: role.name,
                value: role.id,
              }))}
              rules={{ required: 'Select at least one role' }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={() => closeModal()} variant="outlined">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {user ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default UserForm;
