import {
  Science as FlaskConical,
  Folder,
  Dashboard,
  Checklist as ListChecks,
  Medication as Pill,
  Route,
  Straighten as RulerDimensionLine,
  Settings,
  Vaccines as Syringe,
  Group as Users,
} from '@mui/icons-material';
import type { ISidebarOption } from '@/interfaces/ISidebar';

export const sidebarItems: ISidebarOption[] = [
  { label: 'sidebar.dashboard', icon: Dashboard, path: '/dashboard' },
  { label: 'sidebar.patients', icon: Users, path: '/patients' },
  { label: 'sidebar.medicines', icon: Pill, path: '/medicines' },
  { label: 'sidebar.vaccines', icon: Syringe, path: '/vaccines' },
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
    ],
  },
];
