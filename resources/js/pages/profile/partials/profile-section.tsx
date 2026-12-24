import type { ReactNode, SubmitEventHandler } from 'react';
import { Save } from '@mui/icons-material';
import { Box, Button, Card, Grid, Stack, Typography } from '@mui/material';

type Props = {
  title: string;
  description: string;
  submitLabel: string;
  isProcessing: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  children: ReactNode;
};

const ProfileSection = ({
  title,
  description,
  submitLabel,
  isProcessing,
  onSubmit,
  children,
}: Props) => (
  <Card component="section" sx={{ p: { xs: 2, sm: 3 } }}>
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 4 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {description}
        </Typography>
      </Grid>
      <Grid size={{ xs: 12, md: 8 }}>
        <Box component="form" onSubmit={onSubmit} noValidate>
          <Stack spacing={2.5}>
            {children}
            <Button
              type="submit"
              variant="contained"
              disabled={isProcessing}
              startIcon={<Save sx={{ fontSize: 16 }} />}
              sx={{ alignSelf: 'flex-end' }}
            >
              {submitLabel}
            </Button>
          </Stack>
        </Box>
      </Grid>
    </Grid>
  </Card>
);

export default ProfileSection;
