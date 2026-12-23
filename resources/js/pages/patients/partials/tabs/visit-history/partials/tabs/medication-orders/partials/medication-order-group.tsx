import { Box, Button, IconButton } from '@mui/material';
import { router } from '@inertiajs/react';
import {
  Edit,
  StopCircle,
  PlayArrow,
  Pause,
  RestartAlt,
} from '@mui/icons-material';

import { ORDER_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import { useModal } from '@/components/ui/modal';
import type { IMedicationOrder, IMedicationAdministration } from '@/interfaces';

import CycleRow from './cycle-row';

type Props = {
  order: IMedicationOrder;
  visitId: number;
  onEdit: (order: IMedicationOrder) => void;
};
const MedicationOrderGroup = ({ order, visitId, onEdit }: Props) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const canUpdateOrder = can('update_medication_order');
  const statusBadge = ORDER_STATUS[order.status] ?? ORDER_STATUS.active;
  const medicineName = order.medicine?.name ?? 'Unknown';
  const unitPrice = order.medicine?.unit_price;
  const hasAdministrationActivity = order.administrations.some(
    (d) =>
      d.status === 'provided' ||
      d.status === 'missed' ||
      d.status === 'refused',
  );
  const canEdit =
    !hasAdministrationActivity &&
    (order.status === 'active' || order.status === 'on_hold');
  const totalDoses = order.duration ?? 0;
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
  const handleContinue = () => {
    openAlert({
      message: `Continue ${medicineName}?`,
      description: `Start a new cycle (cycle ${order.cycle_no + 1}) with the same order.`,
      variant: 'info',
      confirmLabel: 'Continue',
      onConfirm: () =>
        router.post(
          route('visits.medications.continue', [visitId, order.id]),
          {},
        ),
    });
  };
  const handleHold = () => {
    openAlert({
      message: `Hold ${medicineName}?`,
      description: 'Pending doses will be paused until the order is resumed.',
      variant: 'warning',
      confirmLabel: 'Hold',
      onConfirm: () =>
        router.post(route('visits.medications.hold', [visitId, order.id]), {}),
    });
  };
  const handleResume = () => {
    router.post(route('visits.medications.resume', [visitId, order.id]), {});
  };
  const administrationsByCycle = order.administrations.reduce<
    Record<number, IMedicationAdministration[]>
  >((acc, admin) => {
    const c = admin.cycle_no ?? 1;

    if (!acc[c]) {
      acc[c] = [];
    }

    acc[c].push(admin);

    return acc;
  }, {});
  const cycles = Object.keys(administrationsByCycle)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <Box
      sx={{
        border: (theme) => `1px solid ${theme.palette.divider}`,
        borderRadius: 2,
        bgcolor: 'common.white',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          px: 3,
          py: 2.5,
          borderBottom:
            cycles.length > 0
              ? (theme) => `1px solid ${theme.palette.divider}`
              : undefined,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 0.5 }}>
            <Box sx={{ fontWeight: 600, fontSize: 16, color: 'text.primary' }}>
              {medicineName}
            </Box>
            <Box
              sx={{
                ...statusBadge.sx,
                display: 'inline-block',
                px: 2,
                py: 0.25,
                borderRadius: 10,
                fontSize: 11,
                fontWeight: 500,
              }}
            >
              {statusBadge.label}
            </Box>
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              color: 'text.secondary',
              fontSize: 13,
              flexWrap: 'wrap',
            }}
          >
            <Box>
              {order.dosage} {order.unit}
            </Box>
            <Box>&middot;</Box>
            <Box>{order.route?.name}</Box>
            <Box>&middot;</Box>
            <Box>{order.interval}</Box>
            {unitPrice != null && (
              <>
                <Box>&middot;</Box>
                <Box>{`$${Number(unitPrice).toFixed(2)} / dose`}</Box>
              </>
            )}
          </Box>
          {order.created_by && (
            <Box sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
              {`Prescribed by ${order.created_by}`}
            </Box>
          )}
          {order.notes && (
            <Box sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
              {order.notes}
            </Box>
          )}
        </Box>

        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}
        >
          {canUpdateOrder && canEdit && (
            <IconButton
              onClick={() => onEdit(order)}
              aria-label="Edit order"
              title="Edit"
            >
              <Edit sx={{ fontSize: 14 }} />
            </IconButton>
          )}
          {canUpdateOrder && order.status === 'active' && (
            <>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={handleHold}
                startIcon={<Pause sx={{ fontSize: 16 }} />}
              >
                Hold
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={handleStop}
                startIcon={<StopCircle sx={{ fontSize: 16 }} />}
              >
                Stop
              </Button>
            </>
          )}
          {canUpdateOrder && order.status === 'on_hold' && (
            <>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={handleResume}
                startIcon={<PlayArrow sx={{ fontSize: 16 }} />}
              >
                Resume
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={handleStop}
                startIcon={<StopCircle sx={{ fontSize: 16 }} />}
              >
                Stop
              </Button>
            </>
          )}
          {canUpdateOrder && order.status === 'completed' && (
            <>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={handleContinue}
                startIcon={<RestartAlt sx={{ fontSize: 16 }} />}
              >
                Continue
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={handleStop}
                startIcon={<StopCircle sx={{ fontSize: 16 }} />}
              >
                Stop
              </Button>
            </>
          )}
          {order.status === 'stopped' && (
            <Box sx={{ fontSize: 12, color: 'text.secondary' }}>Stopped</Box>
          )}
        </Box>
      </Box>

      {cycles.length > 0 ? (
        <Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 4,
              py: 1.5,
              bgcolor: 'action.hover',
              borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
              fontSize: 11,
              fontWeight: 600,
              color: 'text.secondary',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            <Box sx={{ minWidth: 120 }}>Cycle</Box>
            <Box sx={{ flex: 1 }}>Doses</Box>
            <Box>Progress</Box>
          </Box>

          {cycles.map((cycleNo) => {
            const cycleAdministrations = (
              administrationsByCycle[cycleNo] ?? []
            ).sort(
              (a, b) =>
                new Date(a.scheduled_at).getTime() -
                new Date(b.scheduled_at).getTime(),
            );

            return (
              <CycleRow
                key={cycleNo}
                cycleNo={cycleNo}
                administrations={cycleAdministrations}
                totalDoses={totalDoses}
                visitId={visitId}
                orderStatus={order.status}
              />
            );
          })}
        </Box>
      ) : (
        <Box
          sx={{
            px: 3,
            py: 4,
            textAlign: 'center',
            color: 'text.secondary',
            fontSize: 13,
          }}
        >
          No doses scheduled yet
        </Box>
      )}
    </Box>
  );
};

export default MedicationOrderGroup;
