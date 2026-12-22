import { t } from '../../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Lock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { PathSummaryDto } from '../../types/api';
import { ConfirmAction, EmptyState, LoadingRows, PageHeader, StatusMessage } from '../../components/admin/AdminUi';
import { PageControls } from '../../components/admin/PageControls';
import { errorText, numberFormat, plural } from '../../components/admin/adminFormat';
import { useAdminAccess } from './adminAccess';
import PathImportDialog from './PathImportDialog';
import { toast } from '../../components/common/toast';

export default function PathsPage() {
  const { sessionKey } = useAuth();
  const { isAdmin } = useAdminAccess();
  const [paths, setPaths] = useState<PathSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const requestId = useRef(0);
  useEffect(() => {
    const term = query.trim();
    if (term === search) return;
    const timer = setTimeout(() => { setSearch(term); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const load = useCallback(async () => {
    const generation = ++requestId.current;
    try {
      setLoading(true);
      const result = await adminApi.getPathsPage(sessionKey, page, search);
      if (generation !== requestId.current) return;
      setPaths(result.items);
      setHasNext(result.hasNext);
      setError(null);
    } catch (err) {
      if (generation !== requestId.current) return;
      setError(errorText(err, t('Nie udało się pobrać ścieżek.')));
    } finally {
      if (generation === requestId.current) setLoading(false);
    }
  }, [sessionKey, page, search]);

  const cancelLoad = useCallback(() => { requestId.current++; }, []);
  useEffect(() => {
    if (sessionKey) void load();
    return cancelLoad;
  }, [sessionKey, load, cancelLoad]);

  const remove = async (path: PathSummaryDto) => {
    try {
      await adminApi.deletePath(path.id, sessionKey);
      if (paths.length === 1 && page > 0) setPage(page - 1); else await load();
      toast.success(t('Ścieżka „{title}” została usunięta. Jej pokoje wróciły do puli.', { title: path.title }));
    } catch (err) {
      toast.error(errorText(err, t('Nie udało się usunąć ścieżki.')));
    }
  };

  return (
    <>
      <PageHeader
        title={t('Ścieżki')}
        description={t('Ścieżka składa się z rozdziałów, a rozdział z pokoi. Kolejność ustawiasz w edytorze ścieżki.')}
        actions={<>{isAdmin && <PathImportDialog />}<Button asChild><Link to="/admin/paths/new"><Plus />{t('Nowa ścieżka')}</Link></Button></>}
      />
      <div className="relative mb-4 w-full sm:max-w-xs">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label={t('Szukaj ścieżki')}
          placeholder={t('Szukaj po tytule…')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9"
        />
      </div>
      <div className="mb-4 space-y-2">
        {error && <StatusMessage kind="error">{error}</StatusMessage>}
      </div>
      {loading ? (
        <LoadingRows label={t('Ładowanie ścieżek')} />
      ) : paths.length === 0 ? (
        search ? <EmptyState title={t('Brak pasujących ścieżek')} description={t('Zmień frazę wyszukiwania.')} />
          : page > 0 ? <EmptyState title={t('Na tej stronie nie ma ścieżek.')} />
          : <EmptyState title={t('Nie ma jeszcze ścieżek')} description={t('Utwórz pierwszą ścieżkę i dodaj do niej pokoje.')} />
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Tytuł')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('Opis')}</TableHead>
                <TableHead className="text-right">{t('Pokoje')}</TableHead>
                <TableHead className="text-right"><span className="sr-only">{t('Akcje')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paths.map((path) => (
                <TableRow key={path.id}>
                  <TableCell className="font-medium">
                    <Link to={`/admin/paths/${path.id}`} className="hover:text-primary hover:underline underline-offset-4">{path.title}</Link><span className="ml-2 text-xs text-muted-foreground">{path.published === false ? t('Szkic') : t('Opublikowany')}</span>
                    {path.systemKey && <Badge variant="secondary" className="ml-2"><Lock />{t('Systemowa')}</Badge>}
                  </TableCell>
                  <TableCell className="hidden max-w-sm truncate text-muted-foreground md:table-cell">{path.description || t('Bez opisu')}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {numberFormat.format(path.roomsCount)} <span className="sr-only">{plural(path.roomsCount, [t('pokój'), t('pokoje'), t('pokoi')])}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon-sm" aria-label={`${path.systemKey ? t('Zobacz') : t('Edytuj')} ${path.title}`}>
                        <Link to={`/admin/paths/${path.id}`}>{path.systemKey ? <Eye /> : <Pencil />}</Link>
                      </Button>
                      {isAdmin && !path.systemKey && (
                        <ConfirmAction
                          title={t('Usunąć ścieżkę „{title}”?', { title: path.title })}
                          description={t('Rozdziały i zapisy graczy zostaną usunięte. Pokoje zostaną, ale nie będą przypisane do żadnej ścieżki.')}
                          confirmLabel={t('Usuń ścieżkę')}
                          onConfirm={() => remove(path)}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label={t('Usuń {title}', { title: path.title })} className="text-muted-foreground hover:text-destructive">
                              <Trash2 />
                            </Button>
                          }
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <PageControls page={page} hasNext={hasNext} loading={loading} onPage={setPage} />
    </>
  );
}
