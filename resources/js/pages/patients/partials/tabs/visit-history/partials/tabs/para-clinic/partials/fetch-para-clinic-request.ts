import type { IParaClinicRequest } from '@/interfaces';

export const fetchParaClinicRequest = async (
  requestId: number,
  signal: AbortSignal,
): Promise<IParaClinicRequest> => {
  const response = await fetch(route('para-clinic-requests.show', requestId), {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Failed to load the request.');
  }

  return response.json();
};
