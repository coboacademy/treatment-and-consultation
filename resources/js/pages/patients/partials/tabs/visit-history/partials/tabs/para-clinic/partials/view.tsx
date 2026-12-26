import { router } from '@inertiajs/react';
import { CancelOutlined, CheckCircleOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import type { IParaClinicRequest } from '@/interfaces';
import { formatPrice } from '@/utils/format';

import { fetchParaClinicRequest } from './fetch-para-clinic-request';
import { formatRequestDate } from './request-date';
import {
  getPrimaryNextStatus,
  getStatusColor,
  getStatusConfirmation,
  getStatusLabel,
  getStatusTransitions,
} from './status';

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
    const { signal } = controller;

    fetchParaClinicRequest(requestId, signal)
      .then(setData)
      .catch(() => {
        if (!signal.aborted) {
          toast('Failed to load the request details.', { variant: 'error' });
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [requestId, toast]);

  const applyStatus = (status: string) => {
    router.patch(
      route('para-clinic-requests.update-status', requestId),
      { status },
      {
        preserveScroll: true,
        preserveState: true,
        only: ['paraClinicRequests'],
        onStart: () => setIsUpdating(true),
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
    tests.reduce((sum, { price }) => sum + (price ?? 0), 0) || (data.fee ?? 0);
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
            label={getStatusLabel(data.status)}
            color={getStatusColor(data.status)}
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
                  Mark as {getStatusLabel(nextStatus)}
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
                  Cancel request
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
            ['Request Date & Time', formatRequestDate(data.request_date)],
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
                      {test.test_name} {formatPrice(test.price ?? 0)}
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
          Total: {formatPrice(totalFee)}
        </Typography>
      </Stack>
    </DialogContent>
  );
};

export default ParaClinicView;
