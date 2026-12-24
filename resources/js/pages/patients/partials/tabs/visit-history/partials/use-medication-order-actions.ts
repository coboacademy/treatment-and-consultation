import { router } from '@inertiajs/react';

import { useModal } from '@/components/ui/modal';
import type { IMedicationOrder } from '@/interfaces';

export const useMedicationOrderActions = (
  order: IMedicationOrder,
  visitId: number,
) => {
  const { openAlert } = useModal();

  const medicineName = order.medicine?.name ?? 'Unknown';
  const routeParams = [visitId, order.id];

  const openStopAlert = () => {
    openAlert({
      message: `Stop ${medicineName}?`,
      description: 'All pending doses will be cancelled.',
      variant: 'danger',
      confirmLabel: 'Stop medication',
      onConfirm: () =>
        router.post(route('visits.medications.stop', routeParams), {}),
    });
  };

  const openHoldAlert = () => {
    openAlert({
      message: `Hold ${medicineName}?`,
      description: 'Pending doses will be paused until the order is resumed.',
      variant: 'warning',
      confirmLabel: 'Hold medication',
      onConfirm: () =>
        router.post(route('visits.medications.hold', routeParams), {}),
    });
  };

  const openContinueAlert = () => {
    openAlert({
      message: `Continue ${medicineName}?`,
      description: `Start a new cycle (cycle ${order.cycle_no + 1}) with the same order.`,
      variant: 'info',
      confirmLabel: 'Continue medication',
      onConfirm: () =>
        router.post(route('visits.medications.continue', routeParams), {}),
    });
  };

  const resumeOrder = () => {
    router.post(route('visits.medications.resume', routeParams), {});
  };

  return { openStopAlert, openHoldAlert, openContinueAlert, resumeOrder };
};
