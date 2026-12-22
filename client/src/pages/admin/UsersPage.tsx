import { t } from '../../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageControls } from '../../components/admin/PageControls';
import { Coins, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { Role, UserAdminView } from '../../types/api';
import { ConfirmAction, EmptyState, LoadingRows, PageHeader, StatusMessage } from '../../components/admin/AdminUi';
import { dateFormat, errorText } from '../../components/admin/adminFormat';
import { WalletDialog } from './WalletDialog';
import { toast } from '../../components/common/toast';

const roleLabels: Record<Role, string> = { USER: t('Użytkownik'), EXPERT: t('Ekspert'), ADMIN: t('Administrator') };

export default function UsersPage() {
  const { sessionKey } = useAuth();
  const [users, setUsers] = useState<UserAdminView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [walletUser, setWalletUser] = useState<UserAdminView | null>(null);
  const requestId = useRef(0);
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim()); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    const generation = ++requestId.current;
    try {
      setLoading(true);
      const result = await adminApi.getUsersPage(sessionKey, page, search);
      if (generation !== requestId.current) return;
      setUsers(result.items);
      setHasNext(result.hasNext);
      setError(null);
    } catch (err) {
      if (generation !== requestId.current) return;
      setError(errorText(err, t('Nie udało się pobrać użytkowników.')));
    } finally {
      if (generation === requestId.current) setLoading(false);
    }
  }, [sessionKey, page, search]);

  const cancelLoad = useCallback(() => { requestId.current++; }, []);
  useEffect(() => {
    if (sessionKey) void load();
    return cancelLoad;
  }, [sessionKey, load, cancelLoad]);

  const filtered = users;

  const changeRole = async (userId: number, role: Role) => {
    try {
      await adminApi.updateUserRole(userId, role, sessionKey);
      toast.success(t('Zmieniono rolę na „{value}”.', { value: roleLabels[role] }));
      await load();
    } catch (err) {
      toast.error(errorText(err, t('Nie udało się zmienić roli.')));
    }
  };

  const remove = async (userId: number) => {
    try {
      await adminApi.deleteUser(userId, sessionKey);
      toast.success(t('Użytkownik został usunięty.'));
      if (users.length === 1 && page > 0) setPage(page - 1); else await load();
    } catch (err) {
      toast.error(errorText(err, t('Nie udało się usunąć użytkownika.')));
    }
  };

  return (
    <>
      <PageHeader title={t('Użytkownicy')} description={t('Zmieniaj role, przyznawaj Bajty i usuwaj konta. Zmiana roli działa od razu.')} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label={t('Szukaj użytkownika')}
            placeholder={t('Szukaj po nazwie…')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        {!loading && <p className="text-sm text-muted-foreground tabular-nums">{t('{part} z {total}', { part: filtered.length, total: users.length })}</p>}
      </div>
      {error && <div className="mb-4"><StatusMessage kind="error">{error}</StatusMessage></div>}
      {loading ? (
        <LoadingRows label={t('Ładowanie użytkowników')} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t('Nie znaleziono użytkowników')} description={query ? t('Zmień frazę wyszukiwania.') : undefined} />
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">{t('ID')}</TableHead>
                <TableHead>{t('Nazwa')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('E-mail')}</TableHead>
                <TableHead className="w-44">{t('Rola')}</TableHead>
                <TableHead className="hidden lg:table-cell">{t('Dołączył')}</TableHead>
                <TableHead className="w-24"><span className="sr-only">{t('Akcje')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">{user.id}</TableCell>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{user.email}</TableCell>
                  <TableCell>
                    <Select value={user.role} onValueChange={(value) => void changeRole(user.id, value as Role)}>
                      <SelectTrigger size="sm" aria-label={t('Rola użytkownika {username}', { username: user.username })} className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(roleLabels) as Role[]).map((role) => (
                          <SelectItem key={role} value={role}>{roleLabels[role]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                    {dateFormat.format(new Date(user.createdAt))}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" aria-label={t('Bajty użytkownika {username}', { username: user.username })} className="text-muted-foreground" onClick={() => setWalletUser(user)}>
                      <Coins />
                    </Button>
                    <ConfirmAction
                      title={t('Usunąć konto {username}?', { username: user.username })}
                      description={t('Konto, postępy i wiadomości użytkownika zostaną trwale usunięte.')}
                      confirmLabel={t('Usuń konto')}
                      onConfirm={() => remove(user.id)}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={t('Usuń {username}', { username: user.username })} className="text-muted-foreground hover:text-destructive">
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
      <PageControls page={page} hasNext={hasNext} loading={loading} onPage={setPage} />
      <WalletDialog user={walletUser} onClose={() => setWalletUser(null)} />
    </>
  );
}
