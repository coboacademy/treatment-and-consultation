import type { ChipProps } from '@mui/material';

import type {
  IVaccinationAdverseEvent,
  IVaccinationOutcome,
  IVaccinationScreening,
  IVaccinationStatus,
  VaccinationDoseStatus,
} from '@/interfaces';

export const DOSE_STATUS_LABELS: Record<VaccinationDoseStatus, string> = {
  no_history: 'No history',
  due: 'Due',
  too_early: 'Too early',
  complete: 'Complete',
  not_eligible: 'Not eligible',
  interrupted: 'Interrupted',
  invalid: 'Invalid',
};

export const STATUS_COLORS: Record<VaccinationDoseStatus, ChipProps['color']> =
  {
    no_history: 'info',
    due: 'warning',
    too_early: 'default',
    complete: 'success',
    not_eligible: 'error',
    interrupted: 'error',
    invalid: 'error',
  };

export const OUTCOME_LABELS: Record<IVaccinationOutcome['outcome'], string> = {
  no_dose: 'No dose given',
  deferred: 'Deferred',
  referred: 'Referred',
  completed: 'Completed',
};

export const SCREENING_OUTCOME_LABELS: Record<
  IVaccinationScreening['outcome'],
  string
> = {
  eligible: 'Eligible',
  deferred: 'Deferred',
  referred: 'Referred',
};

export const SEVERITY_LABELS: Record<
  IVaccinationAdverseEvent['severity'],
  string
> = {
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
};

export const getLabelOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const getDoseProgress = (status: IVaccinationStatus) =>
  `${status.doses_completed} of ${status.total_doses} doses`;
