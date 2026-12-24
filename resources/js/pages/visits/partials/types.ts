export type VisitData = {
  id: number;
  patient_id: number;
  type: string;
  status: string;
  visit_date: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

export type VisitPatient = {
  id: number;
  khmer_first_name: string;
  khmer_last_name: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  gender: string | null;
};

type VisitRecord = {
  id: number;
  created_by: string | null;
  created_at: string;
};

type MedicationRoute = {
  id: number;
  name: string;
};

export type VisitConsultation = VisitRecord & {
  chief_complaint: string;
  diagnosis: string | null;
  fee: number;
};

export type VisitMedicationOrder = VisitRecord & {
  medicine: string | null;
  route: MedicationRoute | null;
  dosage: number;
  unit: string;
  interval: string;
  status: string;
};

export type VisitPrescriptionItem = {
  id: number;
  medicine: string | null;
  route: MedicationRoute | null;
  unit: string | null;
  morning: number | null;
  afternoon: number | null;
  evening: number | null;
  night: number | null;
  number_of_day: number | null;
  quantity: number | null;
  notes: string | null;
};

export type VisitPrescription = VisitRecord & {
  notes: string | null;
  items: VisitPrescriptionItem[];
};

export type VisitSurveillance = VisitRecord & {
  systolic: number;
  diastolic: number;
  pulse: number;
  temperature: number;
  rr: number;
  spo2: number;
  o2_supply: string;
  note: string | null;
};

export type VisitParaClinicRequest = {
  id: number;
  request_number: string;
  status: string;
  tests_count: number;
  created_at: string;
};
