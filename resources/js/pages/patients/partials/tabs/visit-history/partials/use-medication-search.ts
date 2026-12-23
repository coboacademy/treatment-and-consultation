import { usePage } from '@inertiajs/react';

import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import type { IPatient } from '@/interfaces';

const medicationProps = ['medicationOrders'];

export const useMedicationSearch = (
  visitId: number,
  tab: 'medication-orders' | 'medication-administration',
) => {
  const { props, url } = usePage<{ patient: IPatient }>();
  const search = new URLSearchParams(url.split('?')[1]).get('search');
  const extraParams = { section: 'visit-history', visit: visitId, tab };
  const searchState = useDebouncedSearch({
    route: route('patients.show', props.patient.id),
    searchProp: search,
    extraParams,
    only: medicationProps,
  });
  const baseUrl = route('patients.show', {
    patient: props.patient.id,
    ...extraParams,
    search: search ?? undefined,
  });

  return { ...searchState, baseUrl };
};
