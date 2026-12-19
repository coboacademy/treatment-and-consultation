import {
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
import type { ISidebarOption } from '@/interfaces/ISidebar';

export const sidebarItems: ISidebarOption[] = [
  { label: 'sidebar.dashboard', icon: Dashboard, path: '/dashboard' },
  { label: 'sidebar.patients', icon: Users, path: '/patients' },
  {
    label: 'sidebar.visitManagement',
    icon: CalendarMonth,
    path: '/appointments',
  },
  { label: 'sidebar.medicines', icon: Pill, path: '/medicines' },
  { label: 'sidebar.vaccines', icon: Syringe, path: '/vaccines' },
  { label: 'sidebar.vaccination', icon: Syringe, path: '/vaccination' },
  {
    label: 'sidebar.settings',
    icon: Settings,
    children: [
      {
        label: 'sidebar.categories',
        icon: Folder,
        path: '/settings/categories',
      },
      {
        label: 'sidebar.units',
        icon: RulerDimensionLine,
        path: '/settings/units',
      },
      { label: 'sidebar.routes', icon: Route, path: '/settings/routes' },
      {
        label: 'sidebar.medicineInstructions',
        icon: ListChecks,
        path: '/settings/medicine-instructions',
      },
      {
        label: 'sidebar.diagnosticTests',
        icon: FlaskConical,
        path: '/settings/diagnostic-tests',
      },
      {
        label: 'sidebar.vaccineInventory',
        icon: InventoryIcon,
        path: '/vaccination/inventory',
      },
      {
        label: 'sidebar.vaccinePackages',
        icon: PackageIcon,
        path: '/settings/vaccine-packages',
      },
    ],
  },
];
