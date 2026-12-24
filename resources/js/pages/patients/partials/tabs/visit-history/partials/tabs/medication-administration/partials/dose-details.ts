import dayjs from 'dayjs';

import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';

export const getDoseDetails = (
  order: IMedicationOrder,
  administration: IMedicationAdministration,
) => [
  { label: 'Medicine', value: order.medicine?.name ?? 'Unknown' },
  { label: 'Dose', value: `${order.dosage} ${order.unit}` },
  { label: 'Route', value: order.route?.name },
  {
    label: 'Scheduled',
    value: dayjs(administration.scheduled_at).format('HH:mm'),
  },
];
