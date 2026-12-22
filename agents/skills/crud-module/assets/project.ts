export type ProjectStatus = 'active' | 'archived';

export interface Project {
  id: number;
  name: string;
  status: ProjectStatus;
  created_at: string;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}
