import { t } from '../i18n';
export const PROFILE_INTERESTS: Record<string, string> = {
  WEB: t('Bezpieczeństwo web'), NETWORKS: t('Sieci'), LINUX: 'Linux', WINDOWS: 'Windows',
  PENTESTING: 'Pentesting', SOC: t('Obrona i SOC'), FORENSICS: t('Analiza śledcza'),
  CRYPTOGRAPHY: t('Kryptografia'), REVERSE_ENGINEERING: 'Reverse engineering', PROGRAMMING: t('Programowanie'),
};

export interface ProfilePersonalization {
  bio: string;
  tagline: string;
  interests: string[];
  featuredBadgeIds: number[];
}

export const PROFILE_UPDATED = 'hackademy:profile-updated';

export interface ProfileCompletionStep { label: string; done: boolean }

export function profileCompletion({ customAvatar, profile, canFeature }: {
  customAvatar: boolean; profile: ProfilePersonalization; canFeature: boolean;
}) {
  const steps: ProfileCompletionStep[] = [
    { label: t('Awatar'), done: customAvatar },
    { label: t('Opis'), done: profile.bio.trim().length > 0 },
    { label: t('Zainteresowania'), done: profile.interests.length > 0 },
    ...(canFeature ? [{ label: t('Gablota odznak'), done: profile.featuredBadgeIds.length > 0 }] : []),
  ];
  const percent = Math.round(steps.filter(step => step.done).length / steps.length * 100);
  return { steps, percent };
}
