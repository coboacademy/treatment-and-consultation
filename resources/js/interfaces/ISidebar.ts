import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { ComponentType } from 'react';

export interface ISidebarOption {
  label: string;
  icon?: ComponentType<SvgIconProps>;
  path?: string;
  badge?: number;
  children?: ISidebarOption[];
}