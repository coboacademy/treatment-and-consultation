import type { IOption, PaymentMethod } from '@/interfaces';

export const BILLING_RELOAD_PROPS = ['patientBilling', 'errors', 'flash'];

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer/KHQR',
  card: 'Card',
};

export const PAYMENT_METHOD_OPTIONS: IOption<string>[] = Object.entries(
  PAYMENT_METHODS,
).map(([value, label]) => ({ value, label }));
