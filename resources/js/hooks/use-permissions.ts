import { usePage } from '@inertiajs/react';

import type { Permission } from '@/types';

export const usePermissions = () => {
  const { permissions } = usePage().props.auth;

  return {
    can: (permission: Permission) => permissions.includes(permission),
  };
};
