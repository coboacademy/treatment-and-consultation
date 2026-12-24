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
