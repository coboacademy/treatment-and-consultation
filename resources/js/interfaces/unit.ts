export interface IUnit {
  id: number;
  name: string;
  description: string | null;
  dosage_forms: Array<{ id: number; name: string }>;
  created_at: string;
  updated_at: string;
}

export interface IUnitFormData {
  name: string;
  description: string | null;
  dosage_form_ids: number[];
}
