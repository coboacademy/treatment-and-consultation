export interface IDashboardVaccinationAlert {
  patient: {
    id: number;
    khmer_first_name: string;
    khmer_last_name: string;
    first_name: string | null;
    last_name: string | null;
  };
  vaccine_name: string;
  dose_number: number;
  doses_completed: number;
  total_doses: number;
  due_date: string;
  is_overdue: boolean;
}
