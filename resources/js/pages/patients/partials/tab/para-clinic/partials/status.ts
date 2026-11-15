import type { ChipProps } from '@mui/material';

export type StatusColor = ChipProps['color'];

export const STATUS_OPTIONS: Record<string, string> = {
  pending: 'patients.paraClinic.status.pending',
  requested: 'patients.paraClinic.status.requested',
  completed: 'patients.paraClinic.status.completed',
  cancelled: 'patients.paraClinic.status.cancelled',
};

export const STATUS_COLORS: Record<string, StatusColor> = {
  pending: 'warning',
  requested: 'info',
  completed: 'success',
  cancelled: 'error',
};

export const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['requested', 'cancelled'],
  requested: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const getStatusTransitions = (status: string): string[] =>
  STATUS_TRANSITIONS[status] ?? [];

export const getPrimaryNextStatus = (status: string): string | null =>
  getStatusTransitions(status).find((next) => next !== 'cancelled') ?? null;
