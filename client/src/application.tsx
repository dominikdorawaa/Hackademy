import { ClerkProvider } from '@clerk/react';
import { StrictMode } from 'react';
import type { ComponentProps } from 'react';
import { RouterProvider } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import App from './App';
import { clerkAppearance } from './components/auth/clerkAppearance';
import { clerkLanguage } from './components/auth/clerkLanguage';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import AppErrorPage from './pages/AppErrorPage';

export const routes: RouteObject[] = [{ path: '*', element: <App />, errorElement: <AppErrorPage /> }];

interface ApplicationProps extends Pick<ComponentProps<typeof RouterProvider>, 'router'> { publishableKey: string }

function ClerkApplication({ router, publishableKey }: ApplicationProps) {
  const { theme, reducedMotion } = useTheme();
  return <ClerkProvider publishableKey={publishableKey} {...clerkLanguage} appearance={clerkAppearance(theme, reducedMotion)}>
    <RouterProvider router={router} />
  </ClerkProvider>;
}

/** The same tree runs in the browser and in the prerender, so the static page can be hydrated. */
export function Application(props: ApplicationProps) {
  return <StrictMode><ThemeProvider><ClerkApplication {...props} /></ThemeProvider></StrictMode>;
}
