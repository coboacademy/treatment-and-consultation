import {
  AdminPanelSettingsOutlined,
  LocalShippingOutlined,
  ShoppingCartOutlined,
  ManageAccountsOutlined,
  Science as FlaskConical,
  DashboardOutlined as Dashboard,
  Checklist as ListChecks,
  MedicationOutlined as Pill,
  CalendarMonthOutlined as CalendarMonth,
  Route,
  Straighten as RulerDimensionLine,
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
    label: 'Appointment',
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
    label: 'Purchases',
    icon: ShoppingCartOutlined,
    path: getPath('purchases.index'),
    permission: 'view_stock',
  },
  {
    label: 'Vaccines',
    icon: Syringe,
    path: getPath('vaccines.index'),
    permission: 'view_vaccine',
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
        label: 'Units',
        icon: RulerDimensionLine,
        path: getPath('settings.units.index'),
        permission: 'view_unit',
      },
      {
        label: 'Suppliers',
        icon: LocalShippingOutlined,
        path: getPath('settings.suppliers.index'),
        permission: 'view_supplier',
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
        label: 'Dosage Forms',
        icon: FlaskConical,
        path: getPath('dosage-forms.index'),
        permission: 'view_dosage_form',
      },
      {
        label: 'Diagnostic Test',
        icon: FlaskConical,
        path: getPath('diagnostic-tests.index'),
        permission: 'view_diagnostic_test',
      },
    ],
  },
];
