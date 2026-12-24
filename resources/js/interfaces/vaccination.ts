export interface IVaccineLot {
  id: number;
  vaccine?: { id: number; name: string } | null;
  lot_number: string;
  expiry_date: string;
  received_quantity: number;
  used_quantity: number;
  remaining_quantity: number;
  unit_cost: number | null;
  received_at: string | null;
  is_active: boolean;
  notes: string | null;
}

export interface IVaccineLotFormData {
  vaccine_id: number | null;
  lot_number: string;
  expiry_date: string;
  received_quantity: number | null;
  unit_cost: number | null;
  received_at: string;
  is_active: boolean;
  notes: string;
}

export interface IVaccinePackageItem {
  id?: number;
  vaccine_id: number;
  vaccine?: { id: number; name: string } | null;
  doses: number;
}

export interface IVaccinePackage {
  id: number;
  name: string;
  description: string | null;
  price: number;
  validity_days: number | null;
  is_active: boolean;
  items: IVaccinePackageItem[];
  created_at: string;
}

export interface IVaccinePackageFormData {
  name: string;
  description: string;
  price: number | null;
  validity_days: number | null;
  is_active: boolean;
  items: Pick<IVaccinePackageItem, 'vaccine_id' | 'doses'>[];
}
