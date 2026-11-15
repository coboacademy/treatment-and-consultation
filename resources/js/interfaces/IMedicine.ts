import { ICategory } from './ICategory';
import { IUnit } from './IUnit';
import { IOption } from './IOption';

export type DosageForm =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'injection'
  | 'ointment'
  | 'cream'
  | 'drops'
  | 'powder'
  | 'spray'
  | 'solution'
  | 'suspension'
  | 'other';

export const DOSAGE_FORMS: IOption<DosageForm>[] = [
  { value: 'tablet', label: 'medicines.dosageForms.tablet' },
  { value: 'capsule', label: 'medicines.dosageForms.capsule' },
  { value: 'syrup', label: 'medicines.dosageForms.syrup' },
  { value: 'injection', label: 'medicines.dosageForms.injection' },
  { value: 'ointment', label: 'medicines.dosageForms.ointment' },
  { value: 'cream', label: 'medicines.dosageForms.cream' },
  { value: 'drops', label: 'medicines.dosageForms.drops' },
  { value: 'powder', label: 'medicines.dosageForms.powder' },
  { value: 'spray', label: 'medicines.dosageForms.spray' },
  { value: 'solution', label: 'medicines.dosageForms.solution' },
  { value: 'suspension', label: 'medicines.dosageForms.suspension' },
  { value: 'other', label: 'medicines.dosageForms.other' },
];

export interface IMedicine {
  id: number;
  name: string;
  dosage_form: DosageForm;
  description: string | null;
  strength: string | null;
  category_id: number | null;
  unit_id: number | null;
  unit_price: number | null;
  category: ICategory | null;
  unit: IUnit | null;
  created_at: string;
  updated_at: string;
}

export interface IMedicineFormData {
  name: string;
  dosage_form: DosageForm;
  description: string | null;
  strength: string | null;
  category_id: number | null;
  unit_id: number | null;
  unit_price: number | null;
}
