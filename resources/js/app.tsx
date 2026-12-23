import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot, type Root } from 'react-dom/client';
import type { ComponentType, ReactNode } from 'react';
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

type PageComponent = ComponentType<any> & {
  layout?: (page: ReactNode) => ReactNode;
};

const rootRegistry = ((
  globalThis as typeof globalThis & {
    __clinicReactRoots?: WeakMap<Element, Root>;
  }
).__clinicReactRoots ??= new WeakMap<Element, Root>());

const Providers = ({ App, props }: { App: ComponentType<any>; props: any }) => {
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
      () => Promise<{ default: PageComponent }>
    >;

    const path = `./pages/${name}.tsx`;
    const mod = await pages[path]();

    if (!mod.default.layout) {
      mod.default.layout = name.startsWith('auth/')
        ? (page: React.ReactNode) => <GuestLayout>{page}</GuestLayout>
        : (page: React.ReactNode) => (
          <AppLayout>{page}</AppLayout>
        );
    }

    return mod as any;
  },
  setup({ el, App, props }) {
    if (!el) return;
    let root = rootRegistry.get(el);
    if (!root) {
      root = createRoot(el);
      rootRegistry.set(el, root);
    }
    root.render(<Providers App={App as ComponentType<any>} props={props} />);
  },
});
