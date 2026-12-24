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

export type StockMovementType = 'opening' | 'dispensing' | 'dispensing_return';

export interface IStockMovement {
  id: number;
  type: StockMovementType;
  quantity: number;
  batch_number: string | null;
  expiry_date: string | null;
  is_expired: boolean;
  reason: string | null;
  user: string | null;
  created_at: string;
  source: {
    id: number;
    patient: { id: number; name: string; visit_id: number | null } | null;
  } | null;
}
