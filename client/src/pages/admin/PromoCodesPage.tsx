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

const statusLabels: Record<PromoCodeStatus, string> = { ACTIVE: 'Aktywny', DISABLED: 'Wyłączony', EXPIRED: 'Po terminie', USED_UP: 'Wykorzystany' };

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
      setError(errorText(err, 'Nie udało się pobrać kodów.'));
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

  const saved = (promo: PromoCode, created: boolean) => {
    setEditor(null);
    if (created) setCodes(current => [promo, ...current]); else replace(promo);
    toast.success(created ? `Kod ${promo.code} jest gotowy.` : `Zapisano kod ${promo.code}.`);
  };

  const toggle = async (promo: PromoCode, active: boolean) => {
    setPending(promo.id);
    try {
      const updated = await adminApi.updatePromoCode(promo.id, { days: promo.days, maxUses: promo.maxUses, expiresOn: promo.expiresOn, active }, sessionKey);
      if (updated) replace(updated);
      toast.success(active ? `Kod ${promo.code} włączony.` : `Kod ${promo.code} wyłączony.`);
    } catch (err) {
      toast.error(errorText(err, 'Nie udało się zmienić kodu.'));
    } finally {
      setPending(null);
    }
  };

  const remove = async (promo: PromoCode) => {
    await adminApi.deletePromoCode(promo.id, sessionKey);
    setCodes(current => current.filter(item => item.id !== promo.id));
    toast.success(`Kod ${promo.code} usunięty.`);
  };

  const addButton = <Button onClick={() => setEditor({ promo: null })}><Plus />Dodaj kod</Button>;

  return (
    <>
      <PageHeader title="Kody promocyjne" description="Kody dają graczom darmowe dni Premium. Użyty kod można wyłączyć, ale nie usunąć." actions={addButton} />
      {error && <div className="mb-4"><StatusMessage kind="error">{error}</StatusMessage></div>}
      {loading ? (
        <LoadingRows label="Ładowanie kodów" />
      ) : codes.length === 0 ? (
        !error && <EmptyState title="Brak kodów" description="Dodaj pierwszy kod promocyjny." />
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kod</TableHead>
                <TableHead>Dni Premium</TableHead>
                <TableHead>Użycia</TableHead>
                <TableHead>Ważny do</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Włączony</TableHead>
                <TableHead className="w-24"><span className="sr-only">Akcje</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {codes.map(promo => (
                <TableRow key={promo.id}>
                  <TableCell className="font-mono font-medium">{promo.code}</TableCell>
                  <TableCell className="tabular-nums">{promo.days}</TableCell>
                  <TableCell className="tabular-nums">
                    {numberFormat.format(promo.usedCount)} {promo.maxUses === null ? '(bez limitu)' : `z ${numberFormat.format(promo.maxUses)}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{promo.expiresOn ? dateFormat.format(new Date(`${promo.expiresOn}T00:00:00`)) : 'Bez terminu'}</TableCell>
                  <TableCell><Badge variant={promo.status === 'ACTIVE' ? 'default' : 'secondary'}>{statusLabels[promo.status]}</Badge></TableCell>
                  <TableCell>
                    <Switch checked={promo.active} disabled={pending === promo.id} aria-label={`Kod ${promo.code} włączony`} onCheckedChange={active => void toggle(promo, active)} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" aria-label={`Edytuj ${promo.code}`} disabled={pending === promo.id} className="text-muted-foreground" onClick={() => setEditor({ promo })}>
                      <Pencil />
                    </Button>
                    <ConfirmAction
                      title={`Usunąć kod ${promo.code}?`}
                      description="Nikt jeszcze nie użył tego kodu. Po usunięciu przestanie działać."
                      confirmLabel="Usuń kod"
                      onConfirm={() => remove(promo)}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={`Usuń ${promo.code}`} disabled={promo.usedCount > 0 || pending === promo.id}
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
      {editor && <PromoCodeDialog promo={editor.promo} onClose={() => setEditor(null)} onSaved={saved} />}
    </>
  );
}
