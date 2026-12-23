import type { Permission } from '@/types';

export interface IRole {
  id: number;
  name: string;
  is_admin: boolean;
  users_count: number;
  permissions: Permission[];
}

export interface IPermissionGroup {
  label: string;
  permissions: { value: Permission; label: string }[];
}

export interface IRoleFormData {
  name: string;
  /** Selected permissions, one list per permission group. */
  permissions: Permission[][];
}
