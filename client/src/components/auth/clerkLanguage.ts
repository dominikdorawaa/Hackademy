import { language } from '../../i18n';
import { localizedPath } from '../../i18n/urls';
import { clerkEnglish, clerkLocalization } from './clerkLocalization';

const path = (target: string) => localizedPath(target, language);

/** Keeps Clerk in the language of the page, both its texts and the addresses it opens. */
export const clerkLanguage = {
  localization: language === 'en' ? clerkEnglish : clerkLocalization,
  signInUrl: path('/login'),
  signUpUrl: path('/register'),
  signInForceRedirectUrl: path('/dashboard'),
  signUpForceRedirectUrl: path('/dashboard'),
  afterSignOutUrl: path('/'),
};
