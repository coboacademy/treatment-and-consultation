import type {
  IVaccinationOutcome,
  IVaccinationScreening,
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
