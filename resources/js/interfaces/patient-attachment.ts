export interface IPatientAttachment {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  uploaded_by: {
    id: number;
    name: string;
  } | null;
  created_at: string;
}
