import type { IRole } from './role';

export type IUserRole = Pick<IRole, 'id' | 'name'>;

export interface IUserAccount {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  roles: IUserRole[];
  created_at: string;
}

export interface IUserAccountFormData {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  roles: number[];
}
