import { router } from '@inertiajs/react';

export const changePatientView = (url: URL) => {
  const needsReload = url.searchParams.has('page') || url.searchParams.has('search');
  url.searchParams.delete('page');
  url.searchParams.delete('search');
  const target = url.pathname + url.search;

  if (needsReload) {
    router.get(target, {}, { replace: true, preserveState: true, preserveScroll: true });

    return;
  }

  router.replace({ url: target, preserveState: true, preserveScroll: true });
};
