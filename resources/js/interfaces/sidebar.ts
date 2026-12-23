import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { ComponentType } from 'react';

import type { Permission } from '@/types';

export interface ISidebarOption {
  label: string;
  icon?: ComponentType<SvgIconProps>;
  path?: string;
  permission?: Permission;
  badge?: number;
  children?: ISidebarOption[];
}