import {
  AdminPanelSettingsOutlined,
  ManageAccountsOutlined,
  Science as FlaskConical,
  Folder,
  DashboardOutlined as Dashboard,
  Checklist as ListChecks,
  MedicationOutlined as Pill,
  CalendarMonthOutlined as CalendarMonth,
  Route,
  Straighten as RulerDimensionLine,
  Inventory2 as InventoryIcon,
  CardMembership as PackageIcon,
  SettingsOutlined as Settings,
  VaccinesOutlined as Syringe,
  GroupOutlined as Users,
} from '@mui/icons-material';
import type { ISidebarOption } from '@/interfaces';

export const sidebarItems: ISidebarOption[] = [
  {
    label: 'Dashboard',
    icon: Dashboard,
    path: '/dashboard',
    permission: 'view_dashboard',
  },
  {
    label: 'Patients',
    icon: Users,
    path: '/patients',
    permission: 'view_patient',
  },
  {
    label: 'Visit Management',
    icon: CalendarMonth,
    path: '/appointments',
    permission: 'view_appointment',
  },
  {
    label: 'Medicines',
    icon: Pill,
    path: '/medicines',
    permission: 'view_medicine',
  },
  {
    label: 'Vaccines',
    icon: Syringe,
    path: '/vaccines',
    permission: 'view_vaccine',
  },
  {
    label: 'Vaccination',
    icon: Syringe,
    path: '/vaccination',
    permission: 'view_vaccination',
  },
  {
    label: 'Settings',
    icon: Settings,
    children: [
      {
        label: 'Users',
        icon: ManageAccountsOutlined,
        path: '/settings/users',
        permission: 'manage_user',
      },
      {
        label: 'Roles',
        icon: AdminPanelSettingsOutlined,
        path: '/settings/roles',
        permission: 'manage_role',
      },
      {
        label: 'Category',
        icon: Folder,
        path: '/settings/categories',
        permission: 'view_category',
      },
      {
        label: 'Units',
        icon: RulerDimensionLine,
        path: '/settings/units',
        permission: 'view_unit',
      },
      {
        label: 'Routes',
        icon: Route,
        path: '/settings/routes',
        permission: 'view_medication_route',
      },
      {
        label: 'Medicine Instructions',
        icon: ListChecks,
        path: '/settings/medicine-instructions',
        permission: 'view_medicine_instruction',
      },
      {
        label: 'Diagnostic Test',
        icon: FlaskConical,
        path: '/settings/diagnostic-tests',
        permission: 'view_diagnostic_test',
      },
      {
        label: 'Vaccine Inventory',
        icon: InventoryIcon,
        path: '/vaccination/inventory',
        permission: 'view_vaccine_lot',
      },
      {
        label: 'Vaccine Packages',
        icon: PackageIcon,
        path: '/settings/vaccine-packages',
        permission: 'view_vaccine_package',
      },
    ],
  },
];
