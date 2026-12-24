import { Typography } from '@mui/material';

export const renderOptionalText = (value?: string | number | null) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );
