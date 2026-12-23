import { Box, Button } from '@mui/material';
import { router } from '@inertiajs/react';
import {
  AccessTime,
  History,
  StopCircle,
  WarningAmber,
} from '@mui/icons-material';

import { ORDER_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import { useModal } from '@/components/ui/modal';
import type { IMedicationOrder, IMedicationAdministration } from '@/interfaces';
import { getEffectiveStatus } from '@/pages/patients/partials/tabs/visit-history/partials/dose-status-badge';
import { formatCreatedDateTime } from '@/utils/format';

type Props = {
  order: IMedicationOrder;
  visitId: number;
  onAdminister: (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
  ) => void;
  onNotAdministered: (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
    variant: 'missed' | 'refused',
  ) => void;
  onViewHistory: (order: IMedicationOrder) => void;
};

function getNextAvailableInfo(order: IMedicationOrder): {
  lastGiven: string | null;
  nextAvailable: string | null;
  hasPending: boolean;
  nextAdmin: IMedicationAdministration | null;
} {
  const sorted = [...order.administrations].sort(
    (a, b) =>
      new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
  );

  const provided = sorted.filter((a) => a.status === 'provided');
  const lastGiven =
    provided.length > 0
      ? (provided[provided.length - 1].administered_at ??
        provided[provided.length - 1].scheduled_at)
      : null;

  const pending = sorted.filter(
    (a) =>
      getEffectiveStatus(a) === 'pending' ||
      getEffectiveStatus(a) === 'overdue',
  );
  const nextAdmin = pending.length > 0 ? pending[0] : null;
  const nextAvailable = nextAdmin ? nextAdmin.scheduled_at : null;

  return {
    lastGiven: lastGiven ? formatCreatedDateTime(lastGiven) : null,
    nextAvailable: nextAvailable ? formatCreatedDateTime(nextAvailable) : null,
    hasPending: pending.length > 0,
    nextAdmin,
  };
}

const MedicationOrderCard = ({
  order,
  visitId,
  onAdminister,
  onNotAdministered,
  onViewHistory,
}: Props) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const canAdminister = can('administer_medication');
  const canUpdateOrder = can('update_medication_order');
  const medicineName = order.medicine?.name ?? 'Unknown';
  const { lastGiven, nextAvailable, hasPending, nextAdmin } =
    getNextAvailableInfo(order);

  const isActive = order.status === 'active';
  const isOnHold = order.status === 'on_hold';
  const isStopped = order.status === 'stopped';
  const isCompleted = order.status === 'completed';

  const handleStop = () => {
    openAlert({
      message: `Stop ${medicineName}?`,
      description: 'All pending doses will be cancelled.',
      variant: 'danger',
      confirmLabel: 'Stop',
      onConfirm: () =>
        router.post(route('visits.medications.stop', [visitId, order.id]), {}),
    });
  };

  const handleResume = () => {
    router.post(route('visits.medications.resume', [visitId, order.id]), {});
  };

  const handleAdministerClick = () => {
    if (nextAdmin) {
      onAdminister(order, nextAdmin);
    }
  };

  const handleMissedClick = () => {
    if (nextAdmin) {
      onNotAdministered(order, nextAdmin, 'missed');
    }
  };

  const handleRefusedClick = () => {
    if (nextAdmin) {
      onNotAdministered(order, nextAdmin, 'refused');
    }
  };

  return (
    <Box
      sx={{
        border: (theme) => `1px solid ${theme.palette.divider}`,
        borderRadius: 2,
        bgcolor: 'common.white',
        overflow: 'hidden',
        opacity: isStopped ? 0.6 : 1,
      }}
    >
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}
            >
              <Box
                sx={{ fontWeight: 600, fontSize: 15, color: 'text.primary' }}
              >
                {medicineName}
              </Box>
              <StatusChip status={order.status} />
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                color: 'text.secondary',
                fontSize: 13,
                flexWrap: 'wrap',
              }}
            >
              <Box>
                {order.dosage} {order.unit}
              </Box>
              <Box sx={{ color: 'divider' }}>&middot;</Box>
              <Box>{order.route?.name}</Box>
              <Box sx={{ color: 'divider' }}>&middot;</Box>
              <Box>{order.interval}</Box>
            </Box>
            {order.notes && (
              <Box sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
                {order.notes}
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      <Box sx={{ px: 3, py: 2, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AccessTime sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Box sx={{ fontSize: 12, color: 'text.secondary' }}>Last:</Box>
          <Box
            sx={{
              fontSize: 13,
              fontWeight: 500,
              color: lastGiven ? 'text.primary' : 'text.secondary',
            }}
          >
            {lastGiven ?? 'Not given'}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AccessTime
            sx={{
              fontSize: 14,
              color: hasPending ? 'primary.main' : 'text.secondary',
            }}
          />
          <Box sx={{ fontSize: 12, color: 'text.secondary' }}>Next:</Box>
          <Box
            sx={{
              fontSize: 13,
              fontWeight: 500,
              color: hasPending ? 'text.primary' : 'text.secondary',
            }}
          >
            {nextAvailable ??
              (isCompleted
                ? 'Completed'
                : isStopped
                  ? 'Stopped'
                  : 'None scheduled')}
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          px: 3,
          py: 1.5,
          borderTop: (theme) => `1px solid ${theme.palette.divider}`,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        {canAdminister && isActive && hasPending && (
          <>
            <Button
              variant="contained"
              size="small"
              onClick={handleAdministerClick}
            >
              Administer
            </Button>
            <Button
              variant="outlined"
              color="warning"
              size="small"
              onClick={handleMissedClick}
              startIcon={<WarningAmber sx={{ fontSize: 16 }} />}
            >
              Missed
            </Button>
            <Button
              variant="outlined"
              color="error"
              size="small"
              onClick={handleRefusedClick}
            >
              Refused
            </Button>
          </>
        )}
        {isActive && !hasPending && (
          <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
            No pending doses
          </Box>
        )}
        {canUpdateOrder && isOnHold && (
          <Button
            variant="outlined"
            color="secondary"
            size="small"
            onClick={handleResume}
          >
            Resume
          </Button>
        )}
        {isCompleted && (
          <Box sx={{ fontSize: 12, color: 'primary.main' }}>
            Treatment completed
          </Box>
        )}
        <Box sx={{ flex: 1 }} />
        <Button
          variant="text"
          color="secondary"
          size="small"
          onClick={() => onViewHistory(order)}
          startIcon={<History sx={{ fontSize: 16 }} />}
        >
          History
        </Button>
        {canUpdateOrder && (isActive || isOnHold) && (
          <Button
            variant="text"
            color="error"
            size="small"
            onClick={handleStop}
            startIcon={<StopCircle sx={{ fontSize: 16 }} />}
          >
            Stop
          </Button>
        )}
      </Box>
    </Box>
  );
};

function StatusChip({ status }: { status: string }) {
  const badge = ORDER_STATUS[status] ?? ORDER_STATUS.active;

  return (
    <Box
      sx={{
        ...badge.sx,
        display: 'inline-block',
        px: 1.5,
        py: 0.125,
        borderRadius: 10,
        fontSize: 10,
        fontWeight: 500,
      }}
    >
      {badge.label}
    </Box>
  );
}

export default MedicationOrderCard;
