import { IUnit } from './unit';
import { IOption } from './option';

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
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'syrup', label: 'Syrup' },
  { value: 'injection', label: 'Injection' },
  { value: 'ointment', label: 'Ointment' },
  { value: 'cream', label: 'Cream' },
  { value: 'drops', label: 'Drops' },
  { value: 'powder', label: 'Powder' },
  { value: 'spray', label: 'Spray' },
  { value: 'solution', label: 'Solution' },
  { value: 'suspension', label: 'Suspension' },
  { value: 'other', label: 'Other' },
];

export type StockWarning = 'low' | 'expiring' | 'expired';

export interface IMedicine {
  id: number;
  name: string;
  label: string;
  dosage_form: DosageForm;
  strength: string | null;
  unit_id: number | null;
  unit_price: number | null;
  low_stock_at: number | null;
  has_stock_history?: boolean;
  stock_quantity?: number;
  expired_quantity?: number;
  stock_warnings?: StockWarning[];
  unit: IUnit | null;
  created_at: string;
  updated_at: string;
}

export interface IMedicineOption {
  id: number;
  name: string;
  dosage_form?: string;
  unit_id?: number | null;
  stock_quantity?: number;
  unit?: Pick<IUnit, 'id' | 'name'> | null;
}

export interface IMedicineFormData {
  name: string;
  dosage_form: DosageForm;
  strength: string | null;
  unit_id: number | null;
  unit_price: number | null;
  low_stock_at: number | null;
}
