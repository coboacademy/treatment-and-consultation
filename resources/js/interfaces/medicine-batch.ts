import { IOption } from './option';

export interface IMedicineBatch {
  id: number;
  batch_number: string | null;
  expiry_date: string | null;
  unit_cost: number | null;
  remaining_quantity: number;
  is_expired: boolean;
}

export interface IOpeningStockFormData {
  quantity: number | null;
  expiry_date: string | null;
  batch_number: string;
  unit_cost: number | null;
}

export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'purchase_void'
  | 'dispensing'
  | 'dispensing_return'
  | 'adjustment';

export type StockAdjustmentReason =
  | 'count_correction'
  | 'damaged'
  | 'expired'
  | 'lost'
  | 'returned_to_supplier'
  | 'used_in_clinic'
  | 'other';

export const STOCK_ADJUSTMENT_REASONS: IOption<StockAdjustmentReason>[] = [
  { value: 'count_correction', label: 'Count correction' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'expired', label: 'Expired' },
  { value: 'lost', label: 'Lost' },
  { value: 'returned_to_supplier', label: 'Returned to supplier' },
  { value: 'used_in_clinic', label: 'Used in clinic' },
  { value: 'other', label: 'Other' },
];

export interface IStockAdjustmentFormData {
  direction: 'add' | 'remove';
  quantity: number | null;
  reason: StockAdjustmentReason | '';
  note: string;
}

export interface IStockMovement {
  id: number;
  type: StockMovementType;
  quantity: number;
  batch_number: string | null;
  expiry_date: string | null;
  is_expired: boolean;
  reason: StockAdjustmentReason | null;
  note: string | null;
  user: string | null;
  created_at: string;
  source: {
    id: number;
    patient: { id: number; name: string; visit_id: number | null } | null;
  } | null;
}
