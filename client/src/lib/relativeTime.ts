import { t } from '../i18n';
export function formatRelativeTimePL(at: number, now = Date.now()) {
  if (Number.isNaN(at)) return '';
  const diffSec = Math.floor((now - at) / 1000);
  if (diffSec < 60) return t('przed chwilą');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t('{diffMin} min temu', { diffMin });
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return t('{diffHr}h temu', { diffHr });
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return t('wczoraj');
  return t('{diffDay} dni temu', { diffDay });
}
