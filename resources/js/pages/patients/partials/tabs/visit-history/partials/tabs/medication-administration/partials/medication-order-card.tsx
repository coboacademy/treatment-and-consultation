import type { ComponentProps } from 'react';
import { Box } from '@mui/material';

import { ORDER_STATUS } from '@/config/status-badges';

import { getDoseSchedule } from './dose-schedule';
import MedicationOrderCardActions from './medication-order-card-actions';
import MedicationOrderSchedule from './medication-order-schedule';

type Props = Omit<
  ComponentProps<typeof MedicationOrderCardActions>,
  'nextDose'
>;

const MedicationOrderCard = ({ order, ...actionProps }: Props) => {
  const statusBadge = ORDER_STATUS[order.status] ?? ORDER_STATUS.active;
  const { lastGivenAt, nextDose } = getDoseSchedule(order);

  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'common.white',
        overflow: 'hidden',
        opacity: order.status === 'stopped' ? 0.6 : 1,
      }}
    >
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <Box sx={{ fontWeight: 600, fontSize: 15, color: 'text.primary' }}>
            {order.medicine?.name ?? 'Unknown'}
          </Box>
          <Box
            sx={{
              ...statusBadge.sx,
              display: 'inline-block',
              px: 1.5,
              py: 0.125,
              borderRadius: 10,
              fontSize: 10,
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

      <MedicationOrderSchedule
        status={order.status}
        lastGivenAt={lastGivenAt}
        nextDose={nextDose}
      />
      <MedicationOrderCardActions
        order={order}
        nextDose={nextDose}
        {...actionProps}
      />
    </Box>
  );
};

export default MedicationOrderCard;
