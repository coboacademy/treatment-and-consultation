import { Head, usePage } from '@inertiajs/react';
import { Avatar, Box, Card, Stack, Typography } from '@mui/material';

import UpdatePasswordForm from './partials/update-password-form';
import UpdateProfileInformationForm from './partials/update-profile-information-form';

type Props = {
  mustVerifyEmail: boolean;
  roles: string[];
  status?: string;
};

const Edit = ({ mustVerifyEmail, roles, status }: Props) => {
  const { user } = usePage().props.auth;

  return (
    <>
      <Head title="Profile" />
      <Box sx={{ p: 3, maxWidth: 'md', mx: 'auto' }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
          <Avatar
            aria-hidden
            sx={{
              width: 56,
              height: 56,
              bgcolor: 'primary.main',
              typography: 'h5',
            }}
          >
            {user?.name.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" component="h1" noWrap>
              {user?.name}
            </Typography>
            <Typography noWrap sx={{ color: 'text.secondary' }}>
              {user?.email}
            </Typography>
          </Box>
        </Stack>
        <Stack spacing={3}>
          <Card component="dl" sx={{ m: 0, p: { xs: 2, sm: 3 } }}>
            <Typography component="dt" variant="body2" color="text.secondary">
              {roles.length > 1 ? 'Roles' : 'Role'}
            </Typography>
            <Typography
              component="dd"
              variant="h6"
              sx={{ m: 0, fontWeight: 700, overflowWrap: 'anywhere' }}
            >
              {roles.join(', ') || 'No role assigned'}
            </Typography>
          </Card>
          <UpdateProfileInformationForm
            mustVerifyEmail={mustVerifyEmail}
            status={status}
          />
          <UpdatePasswordForm />
        </Stack>
      </Box>
    </>
  );
};

export default Edit;
