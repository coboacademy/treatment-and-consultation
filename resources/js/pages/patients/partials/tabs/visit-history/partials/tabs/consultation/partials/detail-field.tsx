import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type Props = {
  label: string;
  children: ReactNode;
};

const DetailField = ({ label, children }: Props) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      variant="caption"
      component="span"
      sx={{
        display: 'block',
        mb: 0.5,
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: 'text.secondary',
      }}
    >
      {label}
    </Typography>
    <Box sx={{ minWidth: 0 }}>
      {children || (
        <Typography component="span" color="text.disabled">
          &mdash;
        </Typography>
      )}
    </Box>
  </Box>
);

export default DetailField;
