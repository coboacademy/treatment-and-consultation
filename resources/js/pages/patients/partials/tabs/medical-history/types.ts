export const statuses = {
  conditions: ['active', 'resolved', 'recorded'],
  surgeries: ['completed'],
  allergies: ['active', 'resolved', 'recorded'],
  medications: ['active', 'stopped', 'completed', 'recorded'],
  vaccinations: ['recorded'],
  family: ['recorded'],
  social: ['recorded', 'active', 'stopped'],
} as const;

export type Section = keyof typeof statuses;

export type HistoryRecord = {
  id: string;
  section: Section;
  name: string;
  date: string | null;
  status: string;
  severity: string | null;
  clinician: string | null;
  source: string;
  notes: string | null;
  editable: boolean;
  sourceId?: number;
  visitId?: number | null;
  dose?: number;
};
