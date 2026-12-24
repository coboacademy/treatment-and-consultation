export const SECTION_STATUSES = {
  conditions: ['active', 'resolved', 'recorded'],
  surgeries: ['completed'],
  allergies: ['active', 'resolved', 'recorded'],
  medications: ['active', 'stopped', 'completed', 'recorded'],
  vaccinations: ['recorded'],
  family: ['recorded'],
  social: ['recorded', 'active', 'stopped'],
} as const;

export type Section = keyof typeof SECTION_STATUSES;

export const SECTION_LABELS: Record<Section | 'overview', string> = {
  overview: 'Overview',
  conditions: 'Medical Conditions',
  surgeries: 'Surgical History',
  allergies: 'Allergy History',
  medications: 'Medication History',
  vaccinations: 'Vaccination History',
  family: 'Family Medical History',
  social: 'Social History',
};

export const FIELD_LABELS: Record<Section, string> = {
  conditions: 'Condition Name',
  surgeries: 'Procedure',
  allergies: 'Allergen',
  medications: 'Medication and strength',
  vaccinations: 'Vaccine and dose',
  family: 'Relative and condition',
  social: 'Social factor or habit',
};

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

export const ADD_LABELS: Record<Section, string> = {
  conditions: 'Add Condition',
  surgeries: 'Add Surgery',
  allergies: 'Add Allergy',
  medications: 'Add Medication',
  vaccinations: 'Add Vaccination',
  family: 'Add Family History',
  social: 'Add Social History',
};

export const EDIT_LABELS: Record<Section, string> = {
  conditions: 'Edit Condition',
  surgeries: 'Edit Surgery',
  allergies: 'Edit Allergy',
  medications: 'Edit Medication',
  vaccinations: 'Edit Vaccination',
  family: 'Edit Family History',
  social: 'Edit Social History',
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
    nameLabel: FIELD_LABELS[section],
    dateLabel: isCondition ? 'Diagnosis Date' : 'Date',
    clinicianLabel: isCondition ? 'Diagnosed By' : 'Clinician',
    hasSeverity: isCondition || section === 'allergies',
    hasClinician: section !== 'family' && section !== 'social',
    requiresDate: isCondition || section === 'vaccinations',
  };
};
