export const HISTORY_SECTIONS = {
  conditions: {
    label: 'Medical Conditions',
    entryLabel: 'Condition',
    nameLabel: 'Condition Name',
    statuses: ['active', 'resolved', 'recorded'],
  },
  surgeries: {
    label: 'Surgical History',
    entryLabel: 'Surgery',
    nameLabel: 'Procedure',
    statuses: ['completed'],
  },
  allergies: {
    label: 'Allergy History',
    entryLabel: 'Allergy',
    nameLabel: 'Allergen',
    statuses: ['active', 'resolved', 'recorded'],
  },
  medications: {
    label: 'Medication History',
    entryLabel: 'Medication',
    nameLabel: 'Medication and strength',
    statuses: ['active', 'stopped', 'completed', 'recorded'],
  },
  vaccinations: {
    label: 'Vaccination History',
    entryLabel: 'Vaccination',
    nameLabel: 'Vaccine and dose',
    statuses: ['recorded'],
  },
  family: {
    label: 'Family Medical History',
    entryLabel: 'Family History',
    nameLabel: 'Relative and condition',
    statuses: ['recorded'],
  },
  social: {
    label: 'Social History',
    entryLabel: 'Social History',
    nameLabel: 'Social factor or habit',
    statuses: ['recorded', 'active', 'stopped'],
  },
} as const;

export type Section = keyof typeof HISTORY_SECTIONS;

export const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  resolved: 'Resolved',
  recorded: 'Recorded',
  completed: 'Completed',
  stopped: 'Stopped',
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
  critical: 'Critical',
  external: 'External Medical Record',
  reported: 'Patient Report',
  clinic: 'Clinic Record',
  profile: 'Patient Profile',
  consultation: 'Consultation',
  prescription: 'Prescription',
  order: 'Medication Order',
  dispensing: 'Dispensing',
  vaccination: 'Vaccination',
};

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

export type HistoryFormData = {
  name: string;
  date: string;
  status: string;
  severity: string;
  clinician: string;
  source: string;
  notes: string;
};

export const getHistoryLabel = (key: string) => STATUS_LABELS[key] ?? key;

export const getSectionFields = (section: Section) => {
  const isCondition = section === 'conditions';

  return {
    nameLabel: HISTORY_SECTIONS[section].nameLabel,
    dateLabel: isCondition ? 'Diagnosis Date' : 'Date',
    clinicianLabel: isCondition ? 'Diagnosed By' : 'Clinician',
    hasSeverity: isCondition || section === 'allergies',
    hasClinician: section !== 'family' && section !== 'social',
    requiresDate: isCondition || section === 'vaccinations',
  };
};
