import type { ICharge, IOption, PaymentMethod } from '@/interfaces';

export const BILLING_RELOAD_PROPS = [
  'patientBilling',
  'consultations',
  'paraClinicRequests',
  'dispensings',
  'errors',
  'flash',
];

export const CHARGE_SOURCES: Record<ICharge['source'], string> = {
  consultation: 'Consultation',
  medicine_dispensing: 'Dispensing',
  para_clinic_request: 'Para clinic',
  vaccine_course_dose: 'Vaccination',
  patient_vaccination: 'Vaccination',
  patient_vaccine_package: 'Vaccine package',
  vaccination_visit_outcome: 'Vaccination',
};

export const MOVED_FROM_VISIT = 'Moved from visit billing';

const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer/KHQR',
  card: 'Card',
};

export const PAYMENT_METHOD_OPTIONS: IOption<string>[] = Object.entries(
  PAYMENT_METHODS,
).map(([value, label]) => ({ value, label }));

export const getPaymentMethod = (method: PaymentMethod | null) =>
  method ? PAYMENT_METHODS[method] : MOVED_FROM_VISIT;
