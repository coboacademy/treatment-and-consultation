export interface IDosageForm {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface IDosageFormFormData {
  name: string;
  description: string | null;
}
