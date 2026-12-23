import { usePage } from '@inertiajs/react';

import type { Permission } from '@/types';

/**
 * Hides what the user cannot use; the server checks every request again.
 * Modal content renders outside the Inertia page: pass it the result as a prop.
 */
export const usePermissions = () => {
  const { permissions } = usePage().props.auth;

  return {
    can: (permission: Permission) => permissions.includes(permission),
  };
};
