import type { IDecision } from './decision';
import type { IMedicine } from './medicine';
import type { IUnit } from './unit';

export interface IPurchase {
  id: number;
  supplier: string;
  received_date: string;
  invoice_number: string | null;
  total: string;
  created_by: string;
  voided: IDecision | null;
}

export interface IPurchaseListItem extends IPurchase {
  lines_count: number;
}

export interface IPurchaseLine {
  id: number;
  medicine: Pick<IMedicine, 'id' | 'label' | 'unit'>;
  packs: number;
  units_per_pack: number;
  cost_per_pack: string;
  quantity: number;
  unit_cost: number;
  total: number;
  expiry_date: string | null;
  is_expired: boolean;
  batch_number: string | null;
}

export interface IPurchaseDetail extends IPurchase {
  notes: string | null;
  created_at: string;
  lines: IPurchaseLine[];
}

export interface IPurchaseMedicine {
  id: number;
  label: string;
  unit: Pick<IUnit, 'id' | 'name'> | null;
  unit_price: number | null;
}

export interface IPurchaseLineFormData {
  medicine_id: number | null;
  packs: number | null;
  units_per_pack: number | null;
  cost_per_pack: number | null;
  expiry_date: string | null;
  batch_number: string;
}

export interface IPurchaseFormData {
  supplier_id: number | null;
  received_date: string;
  invoice_number: string;
  notes: string;
  lines: IPurchaseLineFormData[];
}
