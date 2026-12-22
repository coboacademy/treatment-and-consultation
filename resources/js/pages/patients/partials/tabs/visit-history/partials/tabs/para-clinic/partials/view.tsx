import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  DialogContent,
  Stack,
  CircularProgress,
  Typography,
} from '@mui/material';
import {
  CheckCircleOutlined as CheckCircle,
  CancelOutlined as Cancel,
} from '@mui/icons-material';
import { router } from '@inertiajs/react';
import { useToast } from '@/components/toast';
import { useModal } from '@/components/modal';
import { IParaClinicRequest } from '@/interfaces/IParaClinicRequest';
import { text } from '@/text';
import {
  STATUS_COLORS,
  STATUS_OPTIONS,
  getPrimaryNextStatus,
  getStatusTransitions,
} from '@/pages/patients/partials/tabs/visit-history/partials/tabs/para-clinic/partials/status';
type Props = {
  requestId: number;
};
const ParaClinicView = ({ requestId }: Props) => {
  const t = text;
  const [data, setData] = useState<IParaClinicRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();
  const { openAlert } = useModal();
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    fetch(`/para-clinic-requests/${requestId}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load');
        return res.json();
      })
      .then(setData)
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          toast('Failed to load the request details.', { variant: 'error' });
        }
      })
      .finally(() => setIsLoading(false));
    return () => controller.abort();
  }, [requestId, toast, t]);
  const applyStatus = (status: string) => {
    setIsUpdating(true);
    router.patch(
      `/para-clinic-requests/${requestId}/status`,
      { status },
      {
        preserveScroll: true,
        preserveState: true,
        only: ['paraClinicRequests'],
        onSuccess: () => {
          setData((current) => (current ? { ...current, status } : current));
        },
        onError: () => {
          toast('Failed to update status.', { variant: 'error' });
        },
        onFinish: () => setIsUpdating(false),
      },
    );
  };
  const changeStatus = (status: string) => {
    const statusLabel = STATUS_OPTIONS[status]
      ? t(STATUS_OPTIONS[status])
      : status;
    if (status === 'cancelled' || status === 'completed') {
      openAlert({
        message: 'Change status to {{status}}?'.replace(
          '{{status}}',
          String(statusLabel),
        ),
        description: 'This updates the request workflow status.',
        variant: status === 'cancelled' ? 'danger' : 'warning',
        confirmLabel: 'Confirm',
        onConfirm: () => applyStatus(status),
      });
      return;
    }
    applyStatus(status);
  };
  if (isLoading) {
    return (
      <DialogContent dividers>
        <Stack sx={{ alignItems: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Stack>
      </DialogContent>
    );
  }
  if (!data) return null;
  const tests = data.tests ?? [];
  const totalFee =
    tests.reduce((sum, t) => sum + (t.price ?? 0), 0) || (data.fee ?? 0);
  const nextStatus = getPrimaryNextStatus(data.status);
  const canCancel = getStatusTransitions(data.status).includes('cancelled');
  return (
    <DialogContent dividers>
      <Stack>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Chip
            size="small"
            label={
              STATUS_OPTIONS[data.status]
                ? t(STATUS_OPTIONS[data.status])
                : data.status
            }
            color={STATUS_COLORS[data.status] ?? 'default'}
            sx={{ fontWeight: 500 }}
          />
          {(nextStatus || canCancel) && (
            <Stack direction="row" spacing={1}>
              {nextStatus && (
                <Button
                  size="small"
                  variant="contained"
                  disabled={isUpdating}
                  startIcon={<CheckCircle sx={{ fontSize: 16 }} />}
                  onClick={() => changeStatus(nextStatus)}
                >
                  {'Mark as {{status}}'.replace(
                    '{{status}}',
                    String(
                      STATUS_OPTIONS[nextStatus]
                        ? t(STATUS_OPTIONS[nextStatus])
                        : nextStatus,
                    ),
                  )}
                </Button>
              )}
              {canCancel && (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  disabled={isUpdating}
                  startIcon={<Cancel sx={{ fontSize: 16 }} />}
                  onClick={() => changeStatus('cancelled')}
                >
                  {'Cancelled'}
                </Button>
              )}
            </Stack>
          )}
        </Box>

        <Typography variant="h6" sx={{ mt: 2 }}>
          {'General Information'}
        </Typography>

        <Stack spacing={1}>
          <Box>
            <Typography variant="caption" color="textSecondary">
              {'Request Date & Time'}
            </Typography>
            <Typography>{data.request_date || '—'}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="textSecondary">
              {'Diagnosis'}
            </Typography>
            <Typography>{data.provisional_diagnosis || '—'}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="textSecondary">
              {'Clinical Reason'}
            </Typography>
            <Typography>{data.clinical_reason || '—'}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="textSecondary">
              {'Notes'}
            </Typography>
            <Typography>{data.notes || '—'}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="textSecondary">
              {'Diagnostic Tests'}
            </Typography>
            {tests.length > 0 ? (
              <ul style={{ marginTop: 0 }}>
                {tests.map((test) => (
                  <li key={test.id}>
                    <Typography variant="body1" color="textPrimary">
                      {test.test_name} ${test.price?.toFixed(2) ?? '0.00'}
                    </Typography>
                  </li>
                ))}
              </ul>
            ) : (
              <Typography>—</Typography>
            )}
          </Box>
        </Stack>
        <Typography
          component="h3"
          variant="subtitle1"
          sx={{ pt: 1, borderTop: 1, borderColor: 'divider', fontWeight: 600 }}
        >
          {'Total: ${{amount}}'.replace(
            '{{amount}}',
            String(totalFee.toFixed(2)),
          )}
        </Typography>
      </Stack>
    </DialogContent>
  );
};
export default ParaClinicView;
