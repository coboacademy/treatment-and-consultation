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
    label: 'sidebar.dashboard',
    icon: Dashboard,
    path: '/dashboard',
    permission: 'view_dashboard',
  },
  {
    label: 'sidebar.patients',
    icon: Users,
    path: '/patients',
    permission: 'view_patient',
  },
  {
    label: 'sidebar.visitManagement',
    icon: CalendarMonth,
    path: '/appointments',
    permission: 'view_appointment',
  },
  {
    label: 'sidebar.medicines',
    icon: Pill,
    path: '/medicines',
    permission: 'view_medicine',
  },
  {
    label: 'sidebar.vaccines',
    icon: Syringe,
    path: '/vaccines',
    permission: 'view_vaccine',
  },
  {
    label: 'sidebar.vaccination',
    icon: Syringe,
    path: '/vaccination',
    permission: 'view_vaccination',
  },
  {
    label: 'sidebar.settings',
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
        label: 'sidebar.categories',
        icon: Folder,
        path: '/settings/categories',
        permission: 'view_category',
      },
      {
        label: 'sidebar.units',
        icon: RulerDimensionLine,
        path: '/settings/units',
        permission: 'view_unit',
      },
      {
        label: 'sidebar.routes',
        icon: Route,
        path: '/settings/routes',
        permission: 'view_medication_route',
      },
      {
        label: 'sidebar.medicineInstructions',
        icon: ListChecks,
        path: '/settings/medicine-instructions',
        permission: 'view_medicine_instruction',
      },
      {
        label: 'sidebar.diagnosticTests',
        icon: FlaskConical,
        path: '/settings/diagnostic-tests',
        permission: 'view_diagnostic_test',
      },
      {
        label: 'sidebar.vaccineInventory',
        icon: InventoryIcon,
        path: '/vaccination/inventory',
        permission: 'view_vaccine_lot',
      },
      {
        label: 'sidebar.vaccinePackages',
        icon: PackageIcon,
        path: '/settings/vaccine-packages',
        permission: 'view_vaccine_package',
      },
    ],
  },
];
