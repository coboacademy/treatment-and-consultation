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

const getPath = (name: string) => route(name, undefined, false);

export const sidebarItems: ISidebarOption[] = [
  {
    label: 'Dashboard',
    icon: Dashboard,
    path: getPath('dashboard'),
    permission: 'view_dashboard',
  },
  {
    label: 'Patients',
    icon: Users,
    path: getPath('patients.index'),
    permission: 'view_patient',
  },
  {
    label: 'Visit Management',
    icon: CalendarMonth,
    path: getPath('appointments.index'),
    permission: 'view_appointment',
  },
  {
    label: 'Medicines',
    icon: Pill,
    path: getPath('medicines.index'),
    permission: 'view_medicine',
  },
  {
    label: 'Vaccines',
    icon: Syringe,
    path: getPath('vaccines.index'),
    permission: 'view_vaccine',
  },
  {
    label: 'Vaccination',
    icon: Syringe,
    path: getPath('vaccination.index'),
    permission: 'view_vaccination',
  },
  {
    label: 'Settings',
    icon: Settings,
    children: [
      {
        label: 'Users',
        icon: ManageAccountsOutlined,
        path: getPath('settings.users.index'),
        permission: 'manage_user',
      },
      {
        label: 'Roles',
        icon: AdminPanelSettingsOutlined,
        path: getPath('settings.roles.index'),
        permission: 'manage_role',
      },
      {
        label: 'Category',
        icon: Folder,
        path: getPath('settings.categories.index'),
        permission: 'view_category',
      },
      {
        label: 'Units',
        icon: RulerDimensionLine,
        path: getPath('settings.units.index'),
        permission: 'view_unit',
      },
      {
        label: 'Routes',
        icon: Route,
        path: getPath('routes.index'),
        permission: 'view_medication_route',
      },
      {
        label: 'Medicine Instructions',
        icon: ListChecks,
        path: getPath('medicine-instructions.index'),
        permission: 'view_medicine_instruction',
      },
      {
        label: 'Diagnostic Test',
        icon: FlaskConical,
        path: getPath('diagnostic-tests.index'),
        permission: 'view_diagnostic_test',
      },
      {
        label: 'Vaccine Inventory',
        icon: InventoryIcon,
        path: getPath('vaccination.inventory.index'),
        permission: 'view_vaccine_lot',
      },
      {
        label: 'Vaccine Packages',
        icon: PackageIcon,
        path: getPath('settings.vaccine-packages.index'),
        permission: 'view_vaccine_package',
      },
    ],
  },
];
