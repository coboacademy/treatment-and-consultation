import { Box } from '@mui/material';

import { ORDER_STATUS } from '@/config/status-badges';
import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';
import { formatPrice } from '@/utils/format';

import CycleRow from './cycle-row';
import MedicationOrderActions from './medication-order-actions';

type Props = {
  order: IMedicationOrder;
  visitId: number;
  onEdit: (order: IMedicationOrder) => void;
};

const groupByCycle = (administrations: IMedicationAdministration[]) => {
  const cycles = new Map<number, IMedicationAdministration[]>();

  administrations.forEach((administration) => {
    const cycleNo = administration.cycle_no ?? 1;

    cycles.set(cycleNo, [...(cycles.get(cycleNo) ?? []), administration]);
  });

  return [...cycles.entries()]
    .sort(([first], [second]) => first - second)
    .map(([cycleNo, doses]) => ({
      cycleNo,
      doses: doses.sort(
        (first, second) =>
          new Date(first.scheduled_at).getTime() -
          new Date(second.scheduled_at).getTime(),
      ),
    }));
};

const MedicationOrderGroup = ({ order, visitId, onEdit }: Props) => {
  const statusBadge = ORDER_STATUS[order.status] ?? ORDER_STATUS.active;
  const unitPrice = order.medicine?.unit_price;
  const cycles = groupByCycle(order.administrations);

  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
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
          borderBottom: cycles.length > 0 ? 1 : undefined,
          borderColor: 'divider',
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 0.5 }}>
            <Box sx={{ fontWeight: 600, fontSize: 16, color: 'text.primary' }}>
              {order.medicine?.name ?? 'Unknown'}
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
                <Box>{`${formatPrice(unitPrice)} / dose`}</Box>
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

        <MedicationOrderActions
          order={order}
          visitId={visitId}
          onEdit={onEdit}
        />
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
              borderBottom: 1,
              borderColor: 'divider',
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

          {cycles.map(({ cycleNo, doses }) => (
            <CycleRow
              key={cycleNo}
              cycleNo={cycleNo}
              administrations={doses}
              totalDoses={order.duration ?? 0}
              visitId={visitId}
              orderStatus={order.status}
            />
          ))}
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
