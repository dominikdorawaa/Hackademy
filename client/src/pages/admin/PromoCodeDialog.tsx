import { locale, t } from '../../i18n';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorText } from '../../components/admin/adminFormat';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { PromoCode } from '../../types/api';

const CODE = /^[A-Za-z0-9_-]{3,32}$/;
const MAX_DAYS = 365;
const MAX_USES = 1_000_000;

const wholeNumber = (value: string, max: number) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max;

function PromoCodeForm({ promo, onClose, onSaved }: { promo: PromoCode | null; onClose: () => void; onSaved: (saved: PromoCode, created: boolean) => void }) {
  const { sessionKey } = useAuth();
  const [code, setCode] = useState('');
  const [days, setDays] = useState(String(promo?.days ?? 30));
  const [maxUses, setMaxUses] = useState(promo?.maxUses?.toString() ?? '');
  const [expiresOn, setExpiresOn] = useState(promo?.expiresOn ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const incomplete = (name: string) => (event.currentTarget.elements.namedItem(name) as HTMLInputElement).validity.badInput;
    if (!promo && !CODE.test(code.trim())) { setError(t('Kod może mieć od 3 do 32 znaków: litery bez polskich znaków, cyfry, myślnik i podkreślenie.')); return; }
    if (!wholeNumber(days, MAX_DAYS)) { setError(t('Podaj od 1 do {MAX_DAYS} dni Premium.', { MAX_DAYS })); return; }
    if (incomplete('promo-uses') || (maxUses && !wholeNumber(maxUses, MAX_USES))) { setError(t('Limit użyć musi być liczbą od 1 do {MAX_USES}. Zostaw puste pole, jeśli nie ma limitu.', { MAX_USES: MAX_USES.toLocaleString(locale) })); return; }
    if (incomplete('promo-expires')) { setError(t('Podaj pełną datę albo wyczyść pole „Ważny do”.')); return; }
    setSaving(true);
    setError(null);
    const data = { days: Number(days), maxUses: maxUses ? Number(maxUses) : null, expiresOn: expiresOn || null };
    try {
      const saved = promo
        ? await adminApi.updatePromoCode(promo.id, data, sessionKey)
        : await adminApi.createPromoCode({ ...data, code: code.trim().toUpperCase() }, sessionKey);
      if (saved) onSaved(saved, !promo);
    } catch (err) {
      setError(errorText(err, t('Nie udało się zapisać kodu.')));
      setSaving(false);
    }
  };

  return <form className="grid gap-4" onSubmit={event => void submit(event)} noValidate>
    {!promo && <div className="grid gap-2">
      <Label htmlFor="promo-code">{t('Kod')}</Label>
      <Input id="promo-code" value={code} maxLength={32} autoComplete="off" spellCheck={false} placeholder={t('np. START-2027')} className="font-mono uppercase placeholder:normal-case"
        onChange={event => setCode(event.target.value)} />
    </div>}
    <div className="grid gap-2">
      <Label htmlFor="promo-days">{t('Dni Premium')}</Label>
      <Input id="promo-days" type="number" inputMode="numeric" min={1} max={MAX_DAYS} value={days} onChange={event => setDays(event.target.value)} />
    </div>
    <div className="grid gap-2">
      <Label htmlFor="promo-uses">{t('Limit użyć')}</Label>
      <Input id="promo-uses" type="number" inputMode="numeric" min={1} max={MAX_USES} value={maxUses} placeholder={t('Bez limitu')} aria-describedby="promo-uses-hint"
        onChange={event => setMaxUses(event.target.value)} />
      <p id="promo-uses-hint" className="text-xs text-muted-foreground">{t('Łącznie dla wszystkich graczy. Jeden gracz użyje kodu tylko raz.')}</p>
    </div>
    <div className="grid gap-2">
      <Label htmlFor="promo-expires">{t('Ważny do')}</Label>
      <Input id="promo-expires" type="date" value={expiresOn} aria-describedby="promo-expires-hint" onChange={event => setExpiresOn(event.target.value)} />
      <p id="promo-expires-hint" className="text-xs text-muted-foreground">{t('Kod działa do końca tego dnia. Puste pole oznacza brak terminu.')}</p>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" onClick={onClose}>{t('Anuluj')}</Button>
      <Button type="submit" disabled={saving}>{saving ? t('Zapisuję…') : promo ? t('Zapisz zmiany') : t('Dodaj kod')}</Button>
    </div>
  </form>;
}

export function PromoCodeDialog({ promo, onClose, onSaved }: {
  promo: PromoCode | null; onClose: () => void; onSaved: (saved: PromoCode, created: boolean) => void;
}) {
  return <Dialog open onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{promo ? t('Edytuj kod {code}', { code: promo.code }) : t('Nowy kod promocyjny')}</DialogTitle>
        <DialogDescription>{promo ? t('Zmiany nie wpływają na dni, które gracze już dostali.') : t('Kod daje graczowi darmowe dni Premium. Wielkość liter nie ma znaczenia.')}</DialogDescription>
      </DialogHeader>
      <PromoCodeForm promo={promo} onClose={onClose} onSaved={onSaved} />
    </DialogContent>
  </Dialog>;
}
