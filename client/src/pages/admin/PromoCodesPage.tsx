import { t } from '../../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmAction, EmptyState, LoadingRows, PageHeader, StatusMessage } from '../../components/admin/AdminUi';
import { dateFormat, errorText, numberFormat } from '../../components/admin/adminFormat';
import { toast } from '../../components/common/toast';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { PromoCode, PromoCodeStatus } from '../../types/api';
import { PromoCodeDialog } from './PromoCodeDialog';

const statusLabels: Record<PromoCodeStatus, string> = { ACTIVE: t('Aktywny'), DISABLED: t('Wyłączony'), EXPIRED: t('Po terminie'), USED_UP: t('Wykorzystany') };

export default function PromoCodesPage() {
  const { sessionKey } = useAuth();
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ promo: PromoCode | null } | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const generation = ++requestId.current;
    try {
      setLoading(true);
      const result = await adminApi.getPromoCodes(sessionKey);
      if (generation !== requestId.current) return;
      setCodes(result);
      setError(null);
    } catch (err) {
      if (generation !== requestId.current) return;
      setError(errorText(err, t('Nie udało się pobrać kodów.')));
    } finally {
      if (generation === requestId.current) setLoading(false);
    }
  }, [sessionKey]);

  const cancelLoad = useCallback(() => { requestId.current++; }, []);
  useEffect(() => {
    if (sessionKey) void load();
    return cancelLoad;
  }, [sessionKey, load, cancelLoad]);

  const replace = (saved: PromoCode) => setCodes(current => current.map(item => item.id === saved.id ? saved : item));

  const handleSaved = (promo: PromoCode, created: boolean) => {
    setEditor(null);
    if (created) setCodes(current => [promo, ...current]); else replace(promo);
    toast.success(created ? t('Kod {code} jest gotowy.', { code: promo.code }) : t('Zapisano kod {code}.', { code: promo.code }));
  };

  const toggle = async (promo: PromoCode, active: boolean) => {
    setPending(promo.id);
    try {
      const updated = await adminApi.setPromoCodeActive(promo.id, active, sessionKey);
      if (updated) replace(updated);
      toast.success(active ? t('Kod {code} włączony.', { code: promo.code }) : t('Kod {code} wyłączony.', { code: promo.code }));
    } catch (err) {
      toast.error(errorText(err, t('Nie udało się zmienić kodu.')));
    } finally {
      setPending(null);
    }
  };

  const remove = async (promo: PromoCode) => {
    await adminApi.deletePromoCode(promo.id, sessionKey);
    setCodes(current => current.filter(item => item.id !== promo.id));
    toast.success(t('Kod {code} usunięty.', { code: promo.code }));
  };

  const addButton = <Button onClick={() => setEditor({ promo: null })}><Plus />{t('Dodaj kod')}</Button>;

  return (
    <>
      <PageHeader title={t('Kody promocyjne')} description={t('Kody dają graczom darmowe dni Premium. Użyty kod można wyłączyć, ale nie usunąć.')} actions={addButton} />
      {error && <div className="mb-4"><StatusMessage kind="error">{error}</StatusMessage></div>}
      {loading ? (
        <LoadingRows label={t('Ładowanie kodów')} />
      ) : codes.length === 0 ? (
        !error && <EmptyState title={t('Brak kodów')} description={t('Dodaj pierwszy kod promocyjny.')} />
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Kod')}</TableHead>
                <TableHead>{t('Dni Premium')}</TableHead>
                <TableHead>{t('Użycia')}</TableHead>
                <TableHead>{t('Ważny do')}</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>{t('Włączony')}</TableHead>
                <TableHead className="w-24"><span className="sr-only">{t('Akcje')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {codes.map(promo => (
                <TableRow key={promo.id}>
                  <TableCell className="font-mono font-medium">{promo.code}</TableCell>
                  <TableCell className="tabular-nums">{promo.days}</TableCell>
                  <TableCell className="tabular-nums">
                    {numberFormat.format(promo.usedCount)} {promo.maxUses === null ? t('(bez limitu)') : t('z {limit}', { limit: numberFormat.format(promo.maxUses) })}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{promo.expiresOn ? dateFormat.format(new Date(`${promo.expiresOn}T00:00:00`)) : t('Bez terminu')}</TableCell>
                  <TableCell><Badge variant={promo.status === 'ACTIVE' ? 'default' : 'secondary'}>{statusLabels[promo.status]}</Badge></TableCell>
                  <TableCell>
                    <Switch checked={promo.active} disabled={pending === promo.id} aria-label={t('Kod {code} włączony', { code: promo.code })} onCheckedChange={active => void toggle(promo, active)} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" aria-label={t('Edytuj {code}', { code: promo.code })} disabled={pending === promo.id} className="text-muted-foreground" onClick={() => setEditor({ promo })}>
                      <Pencil />
                    </Button>
                    <ConfirmAction
                      title={t('Usunąć kod {code}?', { code: promo.code })}
                      description={t('Nikt jeszcze nie użył tego kodu. Po usunięciu przestanie działać.')}
                      confirmLabel={t('Usuń kod')}
                      onConfirm={() => remove(promo)}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={t('Usuń {code}', { code: promo.code })} disabled={promo.usedCount > 0 || pending === promo.id}
                          className="text-muted-foreground hover:text-destructive">
                          <Trash2 />
                        </Button>
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {editor && <PromoCodeDialog promo={editor.promo} onClose={() => setEditor(null)} onSaved={handleSaved} />}
    </>
  );
}
