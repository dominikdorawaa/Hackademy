import { languageRedirect, savedLanguage } from '../i18n/urls';
import { savedReducedMotion, savedTheme } from './savedTheme';
import { mayBeSignedIn } from './session';

const HIDDEN = 'data-prerender-hidden';

/** Address of the language version this visitor should get instead of the current one. */
export function visitorRedirect({ location, navigator }: Pick<Window, 'location' | 'navigator'>) {
  return languageRedirect({ location, languages: navigator.languages, userAgent: navigator.userAgent, saved: savedLanguage() });
}

/** Runs in the head of prerendered pages. Hides the static page from visitors who will get a different one. */
export function prepareFirstPaint(page: Pick<Window, 'location' | 'navigator'> = window) {
  const root = document.documentElement;
  root.setAttribute('data-theme', savedTheme());
  const redirect = visitorRedirect(page);
  if (redirect || mayBeSignedIn()) root.setAttribute(HIDDEN, '');
  if (redirect) page.location.replace(redirect);
}

/** The static page shows the default look of a signed-out visitor. Anyone else gets a fresh render. */
export function canHydrate(root: HTMLElement) {
  return root.hasChildNodes() && !document.documentElement.hasAttribute(HIDDEN) && savedTheme() === 'dark' && !savedReducedMotion();
}

export function showApp() {
  document.documentElement.removeAttribute(HIDDEN);
}
