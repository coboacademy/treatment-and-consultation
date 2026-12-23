import { useEffect } from 'react';
import { Alert, IconButton, Snackbar, Stack, Typography } from '@mui/material';
import { Close as X } from '@mui/icons-material';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastData {
  id: string;
  message: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

type Props = ToastData & {
  onClose: (id: string) => void;
};

const Toast = ({
  id,
  message,
  description,
  variant,
  duration,
  onClose,
}: Props) => {
  useEffect(() => {
    if (duration <= 0) return;
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  return (
    <Snackbar
      open
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      sx={{ position: 'static', transform: 'none' }}
    >
      <Alert
        variant="outlined"
        severity={variant}
        role="alert"
        sx={{
          width: 360,
          maxWidth: '100%',
          alignItems: 'flex-start',
          color: 'text.primary',
          bgcolor: 'background.paper',
          borderColor: 'divider',
          borderRadius: 1,
          boxShadow: 6,
        }}
        action={
          <IconButton
            size="small"
            onClick={() => onClose(id)}
            aria-label="Close notification"
          >
            <X sx={{ fontSize: 16 }} />
          </IconButton>
        }
      >
        <Stack spacing={0.25}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {message}
          </Typography>
          {description && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {description}
            </Typography>
          )}
        </Stack>
      </Alert>
    </Snackbar>
  );
};

export default Toast;
