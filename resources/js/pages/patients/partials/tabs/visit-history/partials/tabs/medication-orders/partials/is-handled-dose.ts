import type { IMedicationAdministration } from '@/interfaces';

export const isHandledDose = ({ status }: IMedicationAdministration) =>
  status === 'provided' || status === 'missed' || status === 'refused';
