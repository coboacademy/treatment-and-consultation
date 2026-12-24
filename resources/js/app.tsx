import '../css/app.css';
import {
  createInertiaApp,
  type App as InertiaApp,
  type ResolvedComponent,
} from '@inertiajs/react';
import { createRoot, type Root } from 'react-dom/client';
import type { ComponentProps, ComponentType, ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { ModalProvider } from '@/components/ui/modal';
import { ToastProvider } from '@/components/ui/toast';
import { APP_NAME } from '@/config/app';
import AppLayout from '@/layouts/app-layout';
import GuestLayout from '@/layouts/guest-layout';
import theme from '@/theme';

type ProvidersProps = {
  App: ComponentType<ComponentProps<typeof InertiaApp>>;
  props: ComponentProps<typeof InertiaApp>;
};

const rootRegistry = ((
  globalThis as typeof globalThis & {
    __clinicReactRoots?: WeakMap<Element, Root>;
  }
).__clinicReactRoots ??= new WeakMap<Element, Root>());

const Providers = ({ App, props }: ProvidersProps) => {
  return (
    <ToastProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
          <ModalProvider>
            <App {...props} />
          </ModalProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </ToastProvider>
  );
};

createInertiaApp({
  title: (title) => `${title} - ${APP_NAME}`,
  resolve: async (name) => {
    const pages = import.meta.glob('./pages/**/*.tsx') as Record<
      string,
      () => Promise<{ default: ResolvedComponent }>
    >;

    const path = `./pages/${name}.tsx`;
    const mod = await pages[path]();

    if (!mod.default.layout) {
      mod.default.layout = name.startsWith('auth/')
        ? (page: ReactNode) => <GuestLayout>{page}</GuestLayout>
        : (page: ReactNode) => (
          <AppLayout>{page}</AppLayout>
        );
    }

    return mod.default;
  },
  setup({ el, App, props }) {
    if (!el) return;
    let root = rootRegistry.get(el);
    if (!root) {
      root = createRoot(el);
      rootRegistry.set(el, root);
    }
    root.render(<Providers App={App} props={props} />);
  },
});
