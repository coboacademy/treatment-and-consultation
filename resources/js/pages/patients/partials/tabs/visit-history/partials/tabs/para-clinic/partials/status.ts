import type { ChipProps } from '@mui/material';
import type { AlertDetail, AlertProps } from '@/components/ui/modal/alert';
import type { IParaClinicRequest } from '@/interfaces';

import { formatRequestDate } from './request-date';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  requested: 'Requested',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_COLORS: Record<string, ChipProps['color']> = {
  pending: 'warning',
  requested: 'info',
  completed: 'success',
  cancelled: 'error',
};

const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['requested', 'cancelled'],
  requested: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const getStatusLabel = (status: string) =>
  STATUS_LABELS[status] ?? status;

export const getStatusColor = (status: string) =>
  STATUS_COLORS[status] ?? 'default';

export const getStatusTransitions = (status: string): string[] =>
  STATUS_TRANSITIONS[status] ?? [];

export const getPrimaryNextStatus = (status: string): string | null =>
  getStatusTransitions(status).find((next) => next !== 'cancelled') ?? null;

export const getRequestDetails = (
  request: IParaClinicRequest,
): AlertDetail[] => [
  { label: 'Date', value: formatRequestDate(request.request_date) },
  { label: 'Clinical reason', value: request.clinical_reason || '—' },
];

export const getStatusConfirmation = (
  request: IParaClinicRequest,
  status: string,
): Omit<AlertProps, 'onConfirm' | 'onClose'> | null => {
  if (status === 'cancelled') {
    return {
      message: `Cancel request ${request.request_number}?`,
      description:
        'The request will be marked as cancelled. Its status cannot be changed afterwards.',
      details: getRequestDetails(request),
      variant: 'danger',
      confirmLabel: 'Cancel request',
      cancelLabel: 'Keep request',
    };
  }

  if (status === 'completed') {
    return {
      message: `Complete request ${request.request_number}?`,
      description:
        'The request will be marked as completed. Its status cannot be changed afterwards.',
      details: getRequestDetails(request),
      variant: 'warning',
      confirmLabel: 'Complete request',
    };
  }

  return null;
};
