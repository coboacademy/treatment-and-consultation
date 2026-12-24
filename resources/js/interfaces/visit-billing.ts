export interface IVisitBilling {
  consultation_fees: number;
  dispensing_costs: number;
  paraclinic_costs: number;
  vaccination_fees: number;
  vaccine_package_fees: number;
  vaccination_outcome_fees: number;
  fee: number;
  paid_amount: number;
  payment_status: string;
  payment_date: string | null;
}

export interface IVisitBillingFormData {
  paid_amount: number | null;
}
