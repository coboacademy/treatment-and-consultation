export interface ICharge {
  id: number;
  visit_id: number | null;
  source:
    | 'consultation'
    | 'medicine_dispensing'
    | 'para_clinic_request'
    | 'vaccine_course_dose';
  description: string;
  amount: number | null;
  date: string;
}

export interface IInvoiceLine {
  id: number;
  description: string;
  amount: number;
  date: string;
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'card';

export interface IPayment {
  id: number;
  amount: number;
  method: PaymentMethod;
  date: string;
  received_by: string;
}

export interface IInvoice {
  id: number;
  number: string;
  date: string;
  status: 'Unpaid' | 'Partial' | 'Paid';
  subtotal: number;
  discount: number;
  discount_reason: string | null;
  total: number;
  balance: number;
  created_by: string;
  lines: IInvoiceLine[];
  payments: IPayment[];
}

export interface IPatientBilling {
  today: string;
  not_invoiced_total: number;
  unpaid_balance: number;
  charges: ICharge[];
  invoices: IInvoice[];
}

export interface IInvoiceFormData {
  charge_ids: number[];
  discount: number | null;
  discount_reason: string;
}

export interface IPaymentFormData {
  amount: number | null;
  method: PaymentMethod;
  date: string;
}
