import type { Permission } from './permission';

export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string | null;
}

export interface Auth {
  user: User | null;
  permissions: Permission[];
}
