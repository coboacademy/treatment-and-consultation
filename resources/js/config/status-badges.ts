import {
  amber,
  blue,
  green,
  grey,
  orange,
  purple,
  red,
} from '@mui/material/colors';
import { darken } from '@mui/material/styles';

import type { AppointmentStatus, StockWarning } from '@/interfaces';

export type StatusBadge = {
  label: string;
  sx: { bgcolor: string; color: string };
};

const success = { bgcolor: green[50], color: 'success.dark' };
const warning = { bgcolor: amber[50], color: 'warning.dark' };
const error = { bgcolor: red[50], color: 'error.dark' };
const info = { bgcolor: blue[50], color: blue[900] };
const neutral = { bgcolor: grey[100], color: grey[700] };

export const ORDER_STATUS: Record<string, StatusBadge> = {
  active: { label: 'Active', sx: success },
  on_hold: { label: 'On Hold', sx: warning },
  stopped: { label: 'Stopped', sx: error },
  completed: { label: 'Completed', sx: info },
};

export const DOSE_STATUS: Record<string, StatusBadge> = {
  pending: { label: 'Pending', sx: info },
  provided: { label: 'Provided', sx: success },
  missed: {
    label: 'Missed',
    sx: { bgcolor: orange[50], color: darken(orange[900], 0.35) },
  },
  refused: {
    label: 'Refused',
    sx: { bgcolor: purple[50], color: purple[800] },
  },
  cancelled: {
    label: 'Cancelled',
    sx: neutral,
  },
  overdue: { label: 'Overdue', sx: error },
};

export const VISIT_STATUS = {
  active: { label: 'Ongoing', sx: success },
  closed: {
    label: 'Discharged',
    sx: neutral,
  },
  not_closed: { label: 'Not closed', sx: warning },
} satisfies Record<string, StatusBadge>;

export const APPOINTMENT_STATUS: Record<
  AppointmentStatus | 'not_updated',
  StatusBadge
> = {
  scheduled: { label: 'Scheduled', sx: info },
  arrived: { label: 'Arrived', sx: success },
  cancelled: { label: 'Cancelled', sx: neutral },
  no_show: { label: 'No Show', sx: error },
  not_updated: { label: 'Not updated', sx: warning },
};

export const PAYMENT_STATUS: Record<string, StatusBadge> = {
  Unpaid: { label: 'Unpaid', sx: error },
  Partial: { label: 'Partial', sx: warning },
  Paid: { label: 'Paid', sx: success },
  Void: { label: 'Void', sx: neutral },
};

export const STOCK_WARNING: Record<StockWarning, StatusBadge> = {
  low: { label: 'Low', sx: warning },
  expiring: { label: 'Expiring soon', sx: warning },
  expired: { label: 'Expired', sx: error },
};

export const VACCINATION_STATUS = {
  progress: { label: 'In Progress', sx: info },
  scheduled: { label: 'Scheduled', sx: info },
  completed: { label: 'Completed', sx: success },
  administered: { label: 'Administered', sx: success },
  waived: { label: 'Waived', sx: warning },
  ended: { label: 'Ended with waived doses', sx: warning },
  closed: { label: 'Closed', sx: neutral },
  upcoming: { label: 'Upcoming', sx: neutral },
} satisfies Record<string, StatusBadge>;
