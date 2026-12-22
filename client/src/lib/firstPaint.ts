import { languageRedirect, savedLanguage } from '../i18n/urls';
import { savedReducedMotion, savedTheme } from './savedTheme';
import { mayBeSignedIn } from './session';

const HIDDEN = 'data-prerender-hidden';

export function visitorRedirect({ location, navigator }: Pick<Window, 'location' | 'navigator'>) {
  return languageRedirect({ location, languages: navigator.languages, userAgent: navigator.userAgent, saved: savedLanguage(), referrer: document.referrer });
}

export function prepareFirstPaint(page: Pick<Window, 'location' | 'navigator'> = window) {
  const root = document.documentElement;
  root.setAttribute('data-theme', savedTheme());
  const redirect = visitorRedirect(page);
  if (redirect || mayBeSignedIn()) root.setAttribute(HIDDEN, '');
  if (redirect) page.location.replace(redirect);
}

export function canHydrate(root: HTMLElement) {
  return root.hasChildNodes() && !document.documentElement.hasAttribute(HIDDEN) && savedTheme() === 'dark' && !savedReducedMotion();
}

export function showApp() {
  document.documentElement.removeAttribute(HIDDEN);
}
