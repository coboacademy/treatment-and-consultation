import {
  cardiovascularSymptoms,
  digestiveSymptoms,
  earSymptoms,
  eyeSymptoms,
  musculoskeletalSymptoms,
  neurologicalSymptoms,
  noseSymptoms,
  psychologySymptoms,
  renalReproductiveSymptoms,
  respiratorySymptoms,
  skinSymptoms,
  throatSymptoms,
  type OptionType,
} from '../consultation-template';

export type SymptomKey =
  | 'respiratory_system_symptoms'
  | 'cardiovascular_symptoms'
  | 'neurological_symptoms'
  | 'musculoskeletal_symptoms'
  | 'digestive_symptoms'
  | 'renal_reproductive_symptoms'
  | 'skin_symptoms'
  | 'eye_symptoms'
  | 'ear_symptoms'
  | 'nose_symptoms'
  | 'throat_symptoms'
  | 'psychology_symptoms';

type NoteKey =
  | 'respiratory_system_others_note'
  | 'cardiovascular_others_note'
  | 'neurological_others_note'
  | 'musculoskeletal_others_note'
  | 'digestive_others_note'
  | 'renal_reproductive_others_note'
  | 'skin_others_note'
  | 'eye_others_note'
  | 'ear_others_note'
  | 'nose_others_note'
  | 'throat_others_note'
  | 'psychology_others_note';

type SymptomGroup = {
  title: string;
  name: SymptomKey;
  options: OptionType[];
};

export const SYMPTOM_GROUPS: SymptomGroup[] = [
  {
    title: 'Respiratory',
    name: 'respiratory_system_symptoms',
    options: respiratorySymptoms,
  },
  {
    title: 'Cardiovascular',
    name: 'cardiovascular_symptoms',
    options: cardiovascularSymptoms,
  },
  {
    title: 'Neurological',
    name: 'neurological_symptoms',
    options: neurologicalSymptoms,
  },
  {
    title: 'Musculoskeletal',
    name: 'musculoskeletal_symptoms',
    options: musculoskeletalSymptoms,
  },
  {
    title: 'Digestive',
    name: 'digestive_symptoms',
    options: digestiveSymptoms,
  },
  {
    title: 'Renal / Reproductive',
    name: 'renal_reproductive_symptoms',
    options: renalReproductiveSymptoms,
  },
  {
    title: 'Skin',
    name: 'skin_symptoms',
    options: skinSymptoms,
  },
  {
    title: 'Eye',
    name: 'eye_symptoms',
    options: eyeSymptoms,
  },
  {
    title: 'Ear',
    name: 'ear_symptoms',
    options: earSymptoms,
  },
  {
    title: 'Nose',
    name: 'nose_symptoms',
    options: noseSymptoms,
  },
  {
    title: 'Throat',
    name: 'throat_symptoms',
    options: throatSymptoms,
  },
  {
    title: 'Psychology',
    name: 'psychology_symptoms',
    options: psychologySymptoms,
  },
];

export const SYMPTOM_NOTE_FIELDS: Record<SymptomKey, NoteKey> = {
  respiratory_system_symptoms: 'respiratory_system_others_note',
  cardiovascular_symptoms: 'cardiovascular_others_note',
  neurological_symptoms: 'neurological_others_note',
  musculoskeletal_symptoms: 'musculoskeletal_others_note',
  digestive_symptoms: 'digestive_others_note',
  renal_reproductive_symptoms: 'renal_reproductive_others_note',
  skin_symptoms: 'skin_others_note',
  eye_symptoms: 'eye_others_note',
  ear_symptoms: 'ear_others_note',
  nose_symptoms: 'nose_others_note',
  throat_symptoms: 'throat_others_note',
  psychology_symptoms: 'psychology_others_note',
};

const formatSymptomValue = (value: string) =>
  value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (character: string) => character.toUpperCase());

export const getSymptomLabel = (options: OptionType[], value: string) =>
  options.find((option) => option.value === value)?.label ??
  formatSymptomValue(value);
