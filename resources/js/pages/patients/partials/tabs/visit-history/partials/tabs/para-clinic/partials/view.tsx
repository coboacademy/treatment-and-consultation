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
import { CheckCircleOutlined, CancelOutlined } from '@mui/icons-material';
import { router } from '@inertiajs/react';

import { useToast } from '@/components/ui/toast';
import { useModal } from '@/components/ui/modal';
import { type IParaClinicRequest } from '@/interfaces';
import {
  STATUS_COLORS,
  STATUS_OPTIONS,
  getPrimaryNextStatus,
  getStatusConfirmation,
  getStatusTransitions,
} from '@/pages/patients/partials/tabs/visit-history/partials/tabs/para-clinic/partials/status';

type Props = {
  requestId: number;
  canUpdate: boolean;
};
const ParaClinicView = ({ requestId, canUpdate }: Props) => {
  const [data, setData] = useState<IParaClinicRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();
  const { openAlert } = useModal();
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    fetch(route('para-clinic-requests.show', requestId), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to load');
        }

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
  }, [requestId, toast]);
  const applyStatus = (status: string) => {
    setIsUpdating(true);
    router.patch(
      route('para-clinic-requests.update-status', requestId),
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
    if (!data) {
      return;
    }

    const confirmation = getStatusConfirmation(data, status);

    if (confirmation) {
      openAlert({
        ...confirmation,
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

  if (!data) {
    return null;
  }

  const tests = data.tests ?? [];
  const totalFee =
    tests.reduce((sum, t) => sum + (t.price ?? 0), 0) || (data.fee ?? 0);
  const nextStatus = canUpdate ? getPrimaryNextStatus(data.status) : null;
  const canCancel =
    canUpdate && getStatusTransitions(data.status).includes('cancelled');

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
                ? STATUS_OPTIONS[data.status]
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
                  startIcon={<CheckCircleOutlined sx={{ fontSize: 16 }} />}
                  onClick={() => changeStatus(nextStatus)}
                >
                  {`Mark as ${STATUS_OPTIONS[nextStatus] ?? nextStatus}`}
                </Button>
              )}
              {canCancel && (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  disabled={isUpdating}
                  startIcon={<CancelOutlined sx={{ fontSize: 16 }} />}
                  onClick={() => changeStatus('cancelled')}
                >
                  Cancelled
                </Button>
              )}
            </Stack>
          )}
        </Box>

        <Typography variant="h6" sx={{ mt: 2 }}>
          General Information
        </Typography>

        <Stack spacing={1}>
          {[
            ['Request Date & Time', data.request_date],
            ['Diagnosis', data.provisional_diagnosis],
            ['Clinical Reason', data.clinical_reason],
            ['Notes', data.notes],
          ].map(([label, value]) => (
            <Box key={label}>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
              <Typography>{value || '—'}</Typography>
            </Box>
          ))}
          <Box>
            <Typography variant="caption" color="text.secondary">
              Diagnostic Tests
            </Typography>
            {tests.length > 0 ? (
              <Box component="ul" sx={{ mt: 0 }}>
                {tests.map((test) => (
                  <li key={test.id}>
                    <Typography variant="body1" color="text.primary">
                      {test.test_name} ${test.price?.toFixed(2) ?? '0.00'}
                    </Typography>
                  </li>
                ))}
              </Box>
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
          {`Total: $${totalFee.toFixed(2)}`}
        </Typography>
      </Stack>
    </DialogContent>
  );
};

export default ParaClinicView;
