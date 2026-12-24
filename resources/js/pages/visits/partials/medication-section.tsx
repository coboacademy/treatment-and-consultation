import { Box } from '@mui/material';

import { ORDER_STATUS } from '@/config/status-badges';

import RecordMeta from './record-meta';
import type { VisitMedicationOrder } from './types';
import VisitSection from './visit-section';

type Props = {
  medicationOrders: VisitMedicationOrder[];
};

const renderStatus = (status: string) => {
  const badge = ORDER_STATUS[status] ?? {
    label: status,
    sx: { bgcolor: 'grey.100', color: 'text.secondary' },
  };

  return <Box sx={badge.sx}>{badge.label}</Box>;
};

const MedicationSection = ({ medicationOrders }: Props) => (
  <VisitSection title="Medications" count={medicationOrders.length}>
    {medicationOrders.map((order) => (
      <Box key={order.id}>
        <Box>{order.medicine ?? '—'}</Box>
        <Box>{order.route?.name}</Box>
        <Box>
          {order.dosage} {order.unit} &middot; {order.interval}
        </Box>
        {renderStatus(order.status)}
        <RecordMeta createdAt={order.created_at} createdBy={order.created_by} />
      </Box>
    ))}
  </VisitSection>
);

export default MedicationSection;
