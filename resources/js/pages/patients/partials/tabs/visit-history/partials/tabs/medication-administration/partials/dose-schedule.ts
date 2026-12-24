import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';

import { getEffectiveStatus } from '../../../dose-status-badge';

const isPendingDose = (administration: IMedicationAdministration) =>
  ['pending', 'overdue'].includes(getEffectiveStatus(administration));

export const getDoseSchedule = (order: IMedicationOrder) => {
  const doses = [...order.administrations].sort(
    (first, second) =>
      new Date(first.scheduled_at).getTime() -
      new Date(second.scheduled_at).getTime(),
  );
  const [lastDose] = doses
    .filter(({ status }) => status === 'provided')
    .reverse();

  return {
    lastGivenAt: lastDose
      ? (lastDose.administered_at ?? lastDose.scheduled_at)
      : null,
    nextDose: doses.find(isPendingDose) ?? null,
  };
};
