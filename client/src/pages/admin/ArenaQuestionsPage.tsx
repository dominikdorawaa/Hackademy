import { t } from '../../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArenaDifficultyBadge, ConfirmAction, EmptyState, LoadingRows, PageHeader, StatusMessage } from '../../components/admin/AdminUi';
import { PageControls } from '../../components/admin/PageControls';
import { errorText } from '../../components/admin/adminFormat';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { ArenaQuestionAdmin, ArenaQuestionCategory, ArenaQuestionDifficulty } from '../../types/api';
import ArenaQuestionDialog from './ArenaQuestionDialog';
import { arenaDifficultyLabels, categories, categoryLabels, difficulties } from './arenaQuestionForm';
import { toast } from '../../components/common/toast';

const ALL = 'ALL';

function shorten(text: string, limit = 90) {
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

export default function ArenaQuestionsPage() {
  const { sessionKey } = useAuth();
  const [questions, setQuestions] = useState<ArenaQuestionAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ArenaQuestionCategory | ''>('');
  const [difficulty, setDifficulty] = useState<ArenaQuestionDifficulty | ''>('');
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [editing, setEditing] = useState<ArenaQuestionAdmin | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim()); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    const generation = ++requestId.current;
    try {
      setLoading(true);
      const result = await adminApi.getArenaQuestionsPage(sessionKey, page, { query: search, category, difficulty });
      if (generation !== requestId.current) return;
      setQuestions(result.items);
      setHasNext(result.hasNext);
      setError(null);
    } catch (err) {
      if (generation !== requestId.current) return;
      setError(errorText(err, t('Nie udało się pobrać pytań.')));
    } finally {
      if (generation === requestId.current) setLoading(false);
    }
  }, [sessionKey, page, search, category, difficulty]);

  const cancelLoad = useCallback(() => { requestId.current++; }, []);
  useEffect(() => {
    if (sessionKey) void load();
    return cancelLoad;
  }, [sessionKey, load, cancelLoad]);

  const openEditor = (question: ArenaQuestionAdmin | null) => {
    setEditing(question);
    setEditorOpen(true);
  };

  const saved = (_question: ArenaQuestionAdmin, created: boolean) => {
    setEditorOpen(false);
    toast.success(created ? t('Dodano pytanie do banku areny.') : t('Zapisano zmiany w pytaniu.'));
    if (created && page !== 0) setPage(0); else void load();
  };

  const remove = async (question: ArenaQuestionAdmin) => {
    try {
      await adminApi.deleteArenaQuestion(question.id, sessionKey);
      toast.success(t('Usunięto pytanie. Trwające pojedynki dokończą je bez zmian.'));
      if (questions.length === 1 && page > 0) setPage(page - 1); else await load();
    } catch (err) {
      await load();
      toast.error(errorText(err, t('Nie udało się usunąć pytania.')));
    }
  };

  const filtered = !!(search || category || difficulty);

  return (
    <>
      <PageHeader
        title={t('Pytania areny')}
        description={t('Bank pytań, z którego arena losuje rundy pojedynków. Pokoje CTF nie są źródłem tych pytań.')}
        actions={<Button onClick={() => openEditor(null)}><Plus />{t('Dodaj pytanie')}</Button>}
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative w-full md:max-w-xs">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label={t('Szukaj pytania')}
            placeholder={t('Szukaj w treści i odpowiedziach…')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="grid gap-2 sm:flex">
          <Select value={category || ALL} onValueChange={(value) => { setCategory(value === ALL ? '' : value as ArenaQuestionCategory); setPage(0); }}>
            <SelectTrigger aria-label={t('Filtruj według kategorii')} className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('Wszystkie kategorie')}</SelectItem>
              {categories.map((entry) => <SelectItem key={entry} value={entry}>{categoryLabels[entry]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={difficulty || ALL} onValueChange={(value) => { setDifficulty(value === ALL ? '' : value as ArenaQuestionDifficulty); setPage(0); }}>
            <SelectTrigger aria-label={t('Filtruj według trudności')} className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('Każda trudność')}</SelectItem>
              {difficulties.map((entry) => <SelectItem key={entry} value={entry}>{arenaDifficultyLabels[entry]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="mb-4 space-y-2">
        {error && <StatusMessage kind="error">{error}</StatusMessage>}
      </div>
      {loading ? (
        <LoadingRows label={t('Ładowanie pytań')} />
      ) : questions.length === 0 ? (
        <EmptyState
          title={filtered ? t('Nie znaleziono pytań') : t('Bank pytań jest pusty')}
          description={filtered ? t('Zmień frazę lub filtry.') : t('Dodaj pierwsze pytanie, żeby arena mogła rozpocząć pojedynek.')}
        />
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Pytanie')}</TableHead>
                <TableHead className="hidden w-32 md:table-cell">{t('Kategoria')}</TableHead>
                <TableHead className="hidden w-32 sm:table-cell">{t('Trudność')}</TableHead>
                <TableHead className="w-24"><span className="sr-only">{t('Akcje')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.map((question) => (
                <TableRow key={question.id}>
                  <TableCell className="max-w-0 whitespace-normal">
                    <p className="font-medium break-words text-foreground">{question.content}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {t('Poprawna: {text}', { text: shorten(question.correctAnswer) })}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1 md:hidden">
                      <Badge variant="secondary">{categoryLabels[question.category]}</Badge>
                      <span className="sm:hidden"><ArenaDifficultyBadge difficulty={question.difficulty} /></span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell"><Badge variant="secondary">{categoryLabels[question.category]}</Badge></TableCell>
                  <TableCell className="hidden sm:table-cell"><ArenaDifficultyBadge difficulty={question.difficulty} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={t('Edytuj pytanie: {text}', { text: shorten(question.content, 60) })} onClick={() => openEditor(question)}>
                        <Pencil />
                      </Button>
                      <ConfirmAction
                        title={t('Usunąć to pytanie?')}
                        description={t('„{text}” zniknie z banku. Trwające pojedynki dokończą je bez zmian.', { text: shorten(question.content, 140) })}
                        confirmLabel={t('Usuń pytanie')}
                        onConfirm={() => remove(question)}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={t('Usuń pytanie: {text}', { text: shorten(question.content, 60) })} className="text-muted-foreground hover:text-destructive">
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <PageControls page={page} hasNext={hasNext} loading={loading} onPage={setPage} />
      <ArenaQuestionDialog open={editorOpen} question={editing} onOpenChange={setEditorOpen} onSaved={saved} onFailed={() => void load()} />
    </>
  );
}
