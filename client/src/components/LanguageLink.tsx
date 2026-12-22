import type { ComponentProps } from 'react';
import { useLocation } from 'react-router-dom';
import { language } from '../i18n';
import type { Language } from '../i18n';
import { localizedPath, rememberLanguage } from '../i18n/urls';

const NAMES: Record<Language, string> = { pl: 'Polski', en: 'English' };

/** Opens the same page in the other language and remembers the choice. Loads the page again on purpose, see `startLanguage`. */
export default function LanguageLink({ short = false, ...props }: { short?: boolean } & Omit<ComponentProps<'a'>, 'href' | 'children'>) {
  const { pathname, search, hash } = useLocation();
  const other: Language = language === 'pl' ? 'en' : 'pl';
  return <a {...props} href={localizedPath(`${pathname}${search}${hash}`, other)} hrefLang={other} lang={other}
    aria-label={short ? NAMES[other] : undefined} title={short ? NAMES[other] : undefined} onClick={() => rememberLanguage(other)}>
    {short ? other.toUpperCase() : NAMES[other]}
  </a>;
}
