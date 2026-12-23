import { Head, usePage } from '@inertiajs/react';
import { Avatar, Box, Stack, Typography } from '@mui/material';

import UpdatePasswordForm from './partials/update-password-form';
import UpdateProfileInformationForm from './partials/update-profile-information-form';

type Props = {
  mustVerifyEmail: boolean;
  status?: string;
};

const Edit = ({ mustVerifyEmail, status }: Props) => {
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
