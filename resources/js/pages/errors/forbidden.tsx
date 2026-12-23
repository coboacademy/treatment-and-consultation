import { Head, Link } from '@inertiajs/react';
import { LockOutlined } from '@mui/icons-material';
import { Button, Stack, Typography } from '@mui/material';

const Forbidden = () => (
  <>
    <Head title="Access Denied" />
    <Stack
      sx={{
        height: '100%',
        p: 3,
        gap: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <LockOutlined sx={{ fontSize: 48, color: 'text.secondary' }} />
      <Typography variant="h5" component="h1">
        You do not have access to this page
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 480 }}>
        Your role does not include the permission for this page or action. Ask
        an administrator if you need it.
      </Typography>
      <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
        <Button variant="contained" onClick={() => window.history.back()}>
          Go Back
        </Button>
        <Button
          component={Link as React.ElementType}
          href={route('help')}
          variant="outlined"
        >
          Help
        </Button>
      </Stack>
    </Stack>
  </>
);

export default Forbidden;
