import { Fragment } from 'react';
import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  ErrorOutlined as AlertCircle,
  WarningAmber as AlertTriangle,
} from '@mui/icons-material';

export type AlertVariant = 'danger' | 'warning' | 'info';

export interface AlertDetail {
  label: string;
  value: string;
}

export interface AlertProps {
  message: string;
  description?: string;
  details?: AlertDetail[];
  variant?: AlertVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  onClose: () => void;
}

const severityMap = {
  danger: 'error',
  warning: 'warning',
  info: 'info',
} as const;

type Props = AlertProps & {
  titleId: string;
  descriptionId: string;
  detailsId: string;
};

const Alert = ({
  message,
  description,
  details = [],
  variant = 'info',
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  onClose,
  titleId,
  descriptionId,
  detailsId,
}: Props) => {
  const severity = severityMap[variant];
  const Icon = variant === 'info' ? AlertCircle : AlertTriangle;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  const handleCancel = () => {
    onCancel?.();
    onClose();
  };

  return (
    <>
      <DialogContent sx={{ p: 3 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              display: 'flex',
              flexShrink: 0,
              p: 1,
              borderRadius: '50%',
              color: `${severity}.main`,
              bgcolor: (theme) => alpha(theme.palette[severity].main, 0.12),
            }}
          >
            <Icon />
          </Box>
          <Box sx={{ minWidth: 0, pt: 1, overflowWrap: 'anywhere' }}>
            <Typography id={titleId} variant="h6" component="h2">
              {message}
            </Typography>
            {description && (
              <Typography
                id={descriptionId}
                variant="body2"
                sx={{ mt: 1, color: 'text.secondary' }}
              >
                {description}
              </Typography>
            )}
          </Box>
        </Stack>
        {details.length > 0 && (
          <Box
            component="dl"
            id={detailsId}
            sx={{
              display: 'grid',
              gridTemplateColumns: 'fit-content(40%) 1fr',
              columnGap: 2,
              rowGap: 1,
              m: 0,
              mt: 2,
              p: 2,
              borderRadius: 1,
              bgcolor: 'grey.100',
              typography: 'body2',
              overflowWrap: 'anywhere',
              '& dd': { m: 0, fontWeight: 600 },
            }}
          >
            {details.map(({ label, value }) => (
              <Fragment key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
          </Box>
        )}
      </DialogContent>
      <DialogActions
        disableSpacing
        sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1,
          px: 3,
          py: 1.5,
          borderTop: 1,
          borderColor: 'divider',
          '& .MuiButton-root': { minHeight: { xs: 44, sm: 0 } },
        }}
      >
        <Button
          autoFocus
          variant="outlined"
          color="inherit"
          onClick={handleCancel}
        >
          {cancelLabel ?? 'Cancel'}
        </Button>
        <Button variant="contained" color={severity} onClick={handleConfirm}>
          {confirmLabel ?? 'Confirm'}
        </Button>
      </DialogActions>
    </>
  );
};

export default Alert;
