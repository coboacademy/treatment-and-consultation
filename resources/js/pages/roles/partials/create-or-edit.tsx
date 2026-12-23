import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';

import CheckboxGroup from '@/components/forms/checkbox-group';
import Input from '@/components/forms/input';
import { useModal } from '@/components/ui/modal';
import type { IPermissionGroup, IRole, IRoleFormData } from '@/interfaces';

type Props = {
  role?: IRole;
  permissionGroups: IPermissionGroup[];
};

const getDefaultRoleValues = (
  permissionGroups: IPermissionGroup[],
  role?: IRole,
): IRoleFormData => ({
  name: role?.name ?? '',
  permissions: permissionGroups.map((group) =>
    group.permissions
      .map(({ value }) => value)
      .filter((permission) => role?.permissions.includes(permission)),
  ),
});

const RoleForm = ({ role, permissionGroups }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<IRoleFormData>({
    defaultValues: getDefaultRoleValues(permissionGroups, role),
  });

  const onSubmit = handleSubmit((data) => {
    const payload = { name: data.name, permissions: data.permissions.flat() };

    const visitOptions = {
      onStart: () => {
        setIsProcessing(true);
        setPermissionError(null);
      },
      onSuccess: () => closeModal(),
      onError: ({ name, ...permissionErrors }: Record<string, string>) => {
        if (name) setError('name', { type: 'server', message: name });

        // The server checks one flat list, so its errors belong to no single group.
        setPermissionError(Object.values(permissionErrors)[0] ?? null);
      },
      onFinish: () => setIsProcessing(false),
    };

    if (role) {
      router.put(
        route('settings.roles.update', role.id),
        payload,
        visitOptions,
      );

      return;
    }

    router.post(route('settings.roles.store'), payload, visitOptions);
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Input
              control={control}
              name="name"
              label="Name"
              placeholder="Enter name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <Typography variant="h6">Permissions</Typography>
            <Typography variant="body2" color="text.secondary">
              A page opens only with its View permission. Patient records also
              need View for Patients, and visit tabs need View for Visits.
            </Typography>
          </Grid>
          {permissionGroups.map((group, index) => (
            <Grid key={group.label} size={{ xs: 12, md: 6 }}>
              <CheckboxGroup
                control={control}
                name={`permissions.${index}`}
                label={group.label}
                options={group.permissions}
                grid
              />
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      {permissionError && (
        <Alert severity="error" sx={{ mx: 3, mt: 2 }}>
          {permissionError}
        </Alert>
      )}
      <DialogActions>
        <Button type="button" onClick={() => closeModal()} variant="outlined" color="secondary">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {role ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default RoleForm;
