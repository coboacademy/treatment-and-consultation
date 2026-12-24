export interface IMedicineDispensing {
  id: number;
  medicine: { id: number; name: string } | null;
  quantity: number;
  unit: string | null;
  visit: { id: number; type: string; created_at: string } | null;
  notes: string | null;
  invoice_lock: string | null;
  dispensed_by: string | null;
  dispensed_at: string;
}

export interface IMedicineDispensingItem {
  medicine_id: number;
  unit_id: number | null;
  quantity: number;
}

export interface IMedicineDispensingFormData {
  visit_id: number | null;
  notes: string;
  items: IMedicineDispensingItem[];
}
