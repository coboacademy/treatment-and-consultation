import type { Auth } from './auth';

export type { Auth, User } from './auth';
export type { Permission } from './permission';

export interface SharedProps {
  auth: Auth;
  flash: {
    success: string | null;
    error: string | null;
  };
}
