export interface ISupplier {
  id: number;
  name: string;
  phone_number: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ISupplierFormData {
  name: string;
  phone_number: string | null;
  address: string | null;
  notes: string | null;
}
