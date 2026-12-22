import { createRoot, hydrateRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router-dom';
import { Application, routes } from './application';
import { language } from './i18n';
import { routerBase } from './i18n/urls';
import { canHydrate, showApp } from './lib/firstPaint';

export function start(root: HTMLElement) {
  const router = createBrowserRouter(routes, { basename: routerBase(language) });
  const application = <Application router={router} publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY} />;
  if (canHydrate(root)) hydrateRoot(root, application);
  else createRoot(root).render(application);
  showApp();
}
