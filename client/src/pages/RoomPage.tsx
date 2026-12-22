import { t } from '../i18n';
import { sanitizeTaskContent } from '../lib/taskContent';
import * as roomApi from '../services/roomApi';
import { request } from '../services/http';
import { rateLimitMessage, retryAfterSeconds, TOO_MANY_REQUESTS } from '../services/rateLimit';
import React, { useState, useEffect, useId, useRef } from 'react';
import { BookOpen, Check, CheckCheck, Download, Flag, HelpCircle, Lightbulb, RotateCcw } from 'lucide-react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { toast } from '../components/common/toast';
import SuccessModal from '../components/common/SuccessModal';
import './RoomPage.css';
import { LoadingSkeleton, Skeleton } from '../components/common/Skeleton';
import type { HintDto, RoomDetailDto } from '../types/api';
import { useRoomReturn } from '../hooks/useRoomReturn';
import { useGameSound } from '../hooks/useGameSound';
import RoomFrame from '../components/room/RoomFrame';
import RoomFooterBar from '../components/room/RoomFooterBar';
import RoomSplit from '../components/room/RoomSplit';
import { RoomTaskList, useStoredFlag } from '../components/room/RoomTaskList';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { PixelSprite, SPRITES } from '../components/PixelSprite';
import { BugReportButton } from '../components/bugReport/BugReportButton';
import { closeRoomActivity, openRoomActivity } from '../services/presenceApi';
import { SUBSCRIPTION_REQUIRED } from '../services/subscriptionApi';
import { formatXp } from '../lib/units';
import { xpAfterHints } from '../lib/level';

const CONNECTION_ERROR = t('Błąd połączenia');
const DOWNLOAD_ERROR = t('Nie udało się pobrać pliku. Spróbuj ponownie.');

const RoomContent = ({ preview = false }: { preview?: boolean }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionKey } = useAuth();
  const playSound = useGameSound();

  const [room, setRoom] = useState<RoomDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [premiumRequired, setPremiumRequired] = useState<string | null>(null);
  const [revealedHints, setRevealedHints] = useState<number[]>([]);
  const [pendingHint, setPendingHint] = useState<number | null>(null);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');

  const [isTrainingMode, setIsTrainingMode] = useState(false);

  const [taskAnswers, setTaskAnswers] = useState<Record<number, string>>({});
  const [activeTask, setActiveTask] = useState(0);
  const [pendingTask, setPendingTask] = useState<number | null>(null);
  const [finishingRoom, setFinishingRoom] = useState(false);
  const [bit, setBit] = useState({ successCount: 0, wrongCount: 0, hintCount: 0, finishCount: 0 });
  const celebrated = useRef(new Set<string>());
  const celebrate = (key: string, finished = false) => {
    if (celebrated.current.has(key)) return;
    celebrated.current.add(key);
    setBit(current => finished ? { ...current, finishCount: current.finishCount + 1 } : { ...current, successCount: current.successCount + 1 });
  };
  const react = (kind: 'wrongCount' | 'hintCount') => setBit(current => ({ ...current, [kind]: current[kind] + 1 }));

  const [answersBlockedUntil, setAnswersBlockedUntil] = useState(0);
  const [wrongAnswersBlock, setWrongAnswersBlock] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const retryIn = Math.max(0, Math.ceil((answersBlockedUntil - now) / 1000));
  const answersBlocked = retryIn > 0;
  const blockAnswers = async (response: Response) => {
    const body: unknown = await response.json().catch(() => null);
    const seconds = retryAfterSeconds(response.headers, body);
    setWrongAnswersBlock(!!body && typeof body === 'object' && (body as { reason?: unknown }).reason === 'room-answer');
    const current = Date.now();
    setNow(current);
    setAnswersBlockedUntil(current + seconds * 1000);
  };
  useEffect(() => {
    if (answersBlockedUntil <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= answersBlockedUntil) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [answersBlockedUntil]);
  const retryNotice = answersBlocked && (
    <p className="room-message is-error" role="status">
      {wrongAnswersBlock ? t('Zbyt wiele błędnych odpowiedzi. Spróbuj ponownie za {retryIn} s.', { retryIn }) : rateLimitMessage(retryIn)}
    </p>
  );

  const [taskFeedback, setTaskFeedback] = useState<{ taskId: number; status: 'success' | 'error'; message: string } | null>(null);
  const wide = useMediaQuery('(min-width: 1100px)');
  const [taskListCollapsed, setTaskListCollapsed] = useStoredFlag('hackademy.roomTaskList.collapsed');

  const titleId = useId();
  const readerRef = useRef<HTMLDivElement>(null);

  const queryParams = new URLSearchParams(location.search);
  const roomReturn = useRoomReturn(preview ? undefined : id, location.search, sessionKey, room?.solved ?? false);

  const hintUnlocked = (hint: HintDto) => preview ? revealedHints.includes(hint.id) : hint.description != null;

  const unlockHint = async (hintId: number) => {
    if (preview) { setRevealedHints(current => [...current, hintId]); react('hintCount'); return; }
    if (pendingHint !== null) return;
    setPendingHint(hintId);
    try {
      const response = await roomApi.unlockHint(id ?? '', hintId, { sessionKey });
      if (!response.ok) {
        toast.error(t('Nie udało się odblokować podpowiedzi. Spróbuj ponownie.'));
        return;
      }
      const unlocked = await response.json();
      setRoom(prev => prev ? { ...prev, tasks: prev.tasks.map(t => ({ ...t, hints: (t.hints ?? []).map(h => h.id === unlocked.id ? unlocked : h) })) } : null);
      react('hintCount');
    } catch {
      toast.error(CONNECTION_ERROR);
    } finally {
      setPendingHint(null);
    }
  };

  const handleDownloadFile = async () => {
      try {
          const response = await (preview ? request<Blob>(`/api/admin/content/rooms/${id}/file`, { auth: { sessionKey } }) : roomApi.downloadFile(id ?? '', { sessionKey }));
          if (response.ok) {
              const blob = await response.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = room?.fileName || t('plik');
              document.body.appendChild(a);
              a.click();
              a.remove();
          } else toast.error(DOWNLOAD_ERROR);
      } catch { toast.error(DOWNLOAD_ERROR); }
  };

  const handleCloseSuccessModal = () => {
      setShowSuccessModal(false);
  };

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const response = await (preview ? request<RoomDetailDto>(`/api/admin/content/rooms/${id}/preview`, { auth: { sessionKey } }) : roomApi.getRoom(id ?? '', { sessionKey }));
        if (!response.ok) {
          const body = await response.json().catch(() => null) as { message?: string; code?: string; pathIds?: number[] } | null;
          if (body?.code === 'PATH_ENROLLMENT_REQUIRED' && body.pathIds?.length) {
            const origin = new URLSearchParams(location.search).get('pathId');
            const pathId = body.pathIds.find(candidate => String(candidate) === origin) ?? body.pathIds[0];
            navigate(`/learn/paths/${pathId}`, { replace: true });
            return;
          }
          if (body?.code === SUBSCRIPTION_REQUIRED) {
            setPremiumRequired(body.message || t('Ten pokój jest w Premium.'));
            return;
          }
          throw new Error(body?.message || 'Failed to fetch room details');
        }
        const data = await response.json();
        setRoom(data);
        if (data.tasks && data.tasks.length > 0) {
            setActiveTask(Math.max(0, data.tasks.findIndex(t => !t.completed)));
        }
      } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
      finally { setLoading(false); }
    };
    if (sessionKey) fetchRoom();
  }, [id, sessionKey, preview, navigate, location.search]);

  const roomId = room?.id;
  const { connected } = useRealtime();
  useEffect(() => {
    if (preview || !roomId || !sessionKey || !connected) return;
    const auth = { sessionKey };
    void openRoomActivity(roomId, auth).catch(() => undefined);
    return () => { void closeRoomActivity(roomId, auth).catch(() => undefined); };
  }, [preview, roomId, sessionKey, connected]);

  useEffect(() => {
    readerRef.current?.scrollTo?.({ top: 0 });
  }, [activeTask]);

  const handleTaskSubmit = async (e: React.FormEvent, taskId: number) => {
    e.preventDefault();
    if (preview) { setRoom(current => current ? { ...current, tasks: current.tasks.map(t => t.id === taskId ? { ...t, completed: true } : t) } : null); return; }
    const answer = taskAnswers[taskId] || '';
    const task = room?.tasks.find((item) => item.id === taskId);
    const answered = !!task?.question || !!task?.requiresAnswer;
    if (!task || task.completed || pendingTask !== null || (answered && (answersBlocked || !answer))) return;

    setPendingTask(taskId);
    setTaskFeedback(null);
    try {
        const response = await roomApi.solveTask(id ?? '', taskId, { answer }, {sessionKey
            });
        if (response.status === TOO_MANY_REQUESTS) {
            await blockAnswers(response);
            return;
        }
        const data = await response.json();
        if (response.ok && data.success) {
            const roomDone = data.message?.includes(t('Pokój ukończony')) ?? false;
            celebrate(`task:${taskId}`, roomDone);
            playSound(roomDone ? 'roomCompleted' : 'taskSolved');
            if (answered && !roomDone) setTaskFeedback({ taskId, status: 'success', message: data.message || t('Poprawna odpowiedź!') });
            setRoom(prev => prev ? ({
                ...prev,
                tasks: prev.tasks.map(t => t.id === taskId ? { ...t, completed: true } : t),
                solved: roomDone ? true : prev.solved
            }) : null);
            if (roomDone) {
                setEarnedPoints(Number('pointsEarned' in data ? data.pointsEarned : 0) || 0);
                setSuccessMessage(t('Wszystkie zadania wykonane! Pokój ukończony.'));
                setShowSuccessModal(true);
            }
        } else {
            if (answered) { playSound('learningError'); react('wrongCount'); }
            setTaskFeedback({ taskId, status: 'error', message: data.message || t('Niepoprawna odpowiedź') });
        }
    } catch { toast.error(CONNECTION_ERROR); }
    finally { setPendingTask(null); }
  };

  const handleCompleteRoom = async () => {
    if (preview) {
      setRoom((previous) => previous ? { ...previous, solved: true } : null);
      setEarnedPoints(0);
      setSuccessMessage(t('Podgląd: postęp i XP nie są zapisywane.'));
      setShowSuccessModal(true);
      return;
    }
    if (finishingRoom) return;
    setFinishingRoom(true);
    try {
      const response = await roomApi.completeTaskRoom(id ?? '', { sessionKey });
      const data = await response.json();
      if (!response.ok || !data.success) {
        toast.error(data.message || t('Nie udało się ukończyć pokoju'));
        return;
      }
      if (!room?.solved) celebrate('room', true);
      playSound(room?.solved ? 'taskSolved' : 'roomCompleted');
      setRoom((previous) => previous ? { ...previous, solved: true } : null);
      setEarnedPoints(Number('pointsEarned' in data ? data.pointsEarned : 0) || 0);
      setSuccessMessage(t('Wszystkie zadania wykonane! Pokój ukończony.'));
      setShowSuccessModal(true);
    } catch {
      toast.error(CONNECTION_ERROR);
    } finally {
      setFinishingRoom(false);
    }
  };

  if (loading) return <div className="room-page-container hackademy-container">
    <LoadingSkeleton label={t('Ładowanie pokoju')} className="hk-skeleton-stack is-loose">
      <Skeleton height={8} radius={4} />
      <div className="hk-skeleton-stack">
        <Skeleton width={110} height={20} />
        <div className="hk-skeleton-row"><Skeleton width={70} height={24} radius={999} /><Skeleton width={70} height={24} radius={999} /></div>
        <Skeleton width="min(520px, 80%)" height={36} />
        <Skeleton width="min(360px, 60%)" height={16} />
      </div>
      <div className="hk-skeleton-stack">
        <Skeleton height={180} radius={12} />
        {[0, 1, 2].map(row => <Skeleton key={row} height={64} radius={12} />)}
      </div>
    </LoadingSkeleton>
  </div>;
  if (premiumRequired) return <div className="hackademy-container" style={{paddingTop: '40px'}}>
    <p role="alert">{premiumRequired}</p>
    <Link className="room-btn room-btn--primary" to="/premium">{t('Zobacz Premium')}</Link>
  </div>;
  if (error) return <div className="hackademy-container" style={{paddingTop: '40px'}}>{t('Błąd: {error}', { error })}</div>;
  if (!room) return <div className="hackademy-container" style={{paddingTop: '40px'}}>{t('Nie znaleziono pokoju')}</div>;

  const unlockedHintCount = (room.tasks || []).reduce((count, t) => count + (t.hints ?? []).filter(hintUnlocked).length, 0);
  const potentialXp = xpAfterHints(room.points, unlockedHintCount);
  const hintCost = potentialXp - xpAfterHints(room.points, unlockedHintCount + 1);
  const isSolved = room.solved;
  const showContent = !isSolved || isTrainingMode;

  const tasks = room.tasks || [];
  const completedTasksCount = tasks.filter(t => t.completed).length;
  const backTo = preview ? (queryParams.get('pathId') ? `/admin/preview/paths/${queryParams.get('pathId')}` : `/admin/paths/rooms/${id}`) : roomReturn.to;
  const nextRoom = preview ? null : roomReturn.next;
  const reportedTask = tasks.length > 0 ? tasks[Math.min(activeTask, tasks.length - 1)].id : undefined;

  const nav = {
    back: {
      title: preview ? (queryParams.get('pathId') ? t('Podgląd ścieżki') : t('Edycja pokoju')) : roomReturn.title,
      label: preview ? t('Powrót') : roomReturn.label,
      disabled: !preview && roomReturn.pending,
      onClick: () => navigate(backTo),
    },
    title: room.title,
    path: preview ? undefined : roomReturn.path,
    progress: tasks.length > 0
      ? { value: completedTasksCount, max: tasks.length, label: t('Postęp pokoju') }
      : { value: isSolved ? 1 : 0, max: 1, label: t('Postęp pokoju') },
    action: preview ? undefined : <BugReportButton className="room-nav-report" context={{ source: 'ROOM', roomId: room.id, taskId: reportedTask }} />,
  };

  const previewBanner = preview && (
    <div role="status" className="room-preview">
      <span>{t('Podgląd administracyjny: postęp i XP nie są zapisywane.')}</span>
      <button type="button" className="room-btn room-btn--small" onClick={() => navigate(`/admin/paths/rooms/${id}`)}>{t('Wróć do edycji pokoju')}</button>
    </div>
  );

  const fileBlock = room.fileName && (
    <div className="room-file">
      <p><strong>{t('Materiały do misji')}</strong>{t('Pobierz plik: {fileName}', { fileName: room.fileName })}</p>
      <button type="button" onClick={handleDownloadFile} className="room-btn room-btn--small">
        <Download aria-hidden="true" />
        {t('Pobierz plik')}
      </button>
    </div>
  );

  const chips = (xp: number) => (
    <div className="room-chips">
      <span className={`room-chip room-chip--${room.difficulty.toLowerCase()}`}>{room.difficulty}</span>
      <span className="room-chip room-chip--points">{formatXp(xp)}</span>
      {isSolved && <span className="room-chip room-chip--done"><Check aria-hidden="true" />{t('Rozwiązany')}</span>}
    </div>
  );

  const finish = isSolved && nextRoom
    ? { label: t('Następny pokój'), primary: true, onClick: () => navigate(nextRoom.to) }
    : { label: t('Zakończ'), disabled: !isSolved && !preview, primary: isSolved, onClick: () => navigate(backTo) };

  const modals = (
    <SuccessModal
      isOpen={showSuccessModal}
      onClose={handleCloseSuccessModal}
      points={earnedPoints}
      message={successMessage}
    />
  );

  if (tasks.length === 0) {
    const descriptionPane = (
      <section className="room-pane" aria-labelledby={titleId}>
        <div className="room-pane-scroll">
          {chips(room.points)}
          <h1 className="room-title" id={titleId}>{room.title}</h1>
          {room.shortDescription && <p className="room-lead">{room.shortDescription}</p>}
          <div className="room-prose"><p style={{ whiteSpace: 'pre-line' }}>{room.description}</p></div>
          {fileBlock}
        </div>
      </section>
    );

    const solvePane = (
      <section className="room-pane" aria-label={t('Rozwiązanie')}>
        <div className="room-pane-scroll room-solve">
          <div className="room-solve-status">
            <PixelSprite sprite={SPRITES.flag} scale={2} still={!isSolved} className="room-solve-flag" />
            <div>
              <p className="room-kicker">{isSolved ? t('Flaga zdobyta') : t('Zdobądź flagę')}</p>
              <p className="room-solve-count">{t('Rozwiązania:')} <strong>{room.solutionsCount}</strong></p>
            </div>
          </div>
          {showContent ? (
            <p className="room-note">{t('Ten pokój nie ma jeszcze zadań. Wróć do niego później.')}</p>
          ) : (
            <div className="room-solved">
              <h2 className="room-section-title">{t('Gratulacje!')}</h2>
              <p>{t('Ukończyłeś to wyzwanie i zdobyłeś {points}.', { points: formatXp(room.points) })}</p>
              <div className="room-solved-actions">
                <button type="button" onClick={() => setIsTrainingMode(true)} className="room-btn">
                  <RotateCcw aria-hidden="true" />
                  {t('Rozwiąż ponownie (Trening)')}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );

    return (
      <RoomFrame nav={nav} label={t('Pokój bez zadań')} className="room-frame--split" mascot={bit}
        footer={<RoomFooterBar title={room.title} badge={<span className="room-chip room-chip--points">{formatXp(room.points)}</span>} next={finish} />}>
        {previewBanner}
        <RoomSplit variant="flat" start={descriptionPane} end={solvePane} initial={0.56} />
        {modals}
      </RoomFrame>
    );
  }

  const taskIndex = Math.min(activeTask, tasks.length - 1);
  const task = tasks[taskIndex];
  const lastTask = taskIndex === tasks.length - 1;
  const allTasksDone = completedTasksCount === tasks.length;
  const firstOpenTask = tasks.findIndex(t => !t.completed);
  const answerId = `${titleId}-answer`;
  const steps = tasks.map((t, index) => ({ key: t.id, title: t.title, done: t.completed, locked: !preview && !t.completed && firstOpenTask >= 0 && index > firstOpenTask }));
  const feedback = taskFeedback?.taskId === task.id && (
    <p className={`room-message is-${taskFeedback.status}`} role={taskFeedback.status === 'error' ? 'alert' : 'status'}>{taskFeedback.message}</p>
  );
  const flagTask = !task.question && task.requiresAnswer;
  const taskHints = task.hints ?? [];
  const nextHint = taskHints.find(hint => !hintUnlocked(hint));
  const hintPrice = isSolved || isTrainingMode ? t('bez utraty XP') : hintCost > 0 ? `−${formatXp(hintCost)}` : t('bez dalszej utraty XP');
  const hintsBlock = showContent && taskHints.length > 0 && (
    <section className="room-hints" aria-labelledby={`${titleId}-hints`}>
      <h3 className="room-section-title" id={`${titleId}-hints`}>{t('Podpowiedzi')}</h3>
      {taskHints.some(hintUnlocked) && <ol>
        {taskHints.filter(hintUnlocked).map(hint => (
          <li key={hint.id} className="room-hint">
            <span className="room-hint-mark" aria-hidden="true"><Lightbulb size={18} /></span>
            <h4>{t('Podpowiedź {value}', { value: hint.order + 1 })}</h4>
            <p>{hint.description}</p>
          </li>
        ))}
      </ol>}
      {nextHint && (
        <button type="button" className="room-btn room-btn--small" disabled={pendingHint !== null} onClick={() => void unlockHint(nextHint.id)}>
          <Lightbulb aria-hidden="true" />
          {t('Podpowiedź ({value}/{count}) · {hintPrice}', { value: nextHint.order + 1, count: taskHints.length, hintPrice })}
        </button>
      )}
    </section>
  );
  const roomMeta = (
    <>
      {chips(isSolved ? room.points : potentialXp)}
      <span className="room-solvers"><CheckCheck aria-hidden="true" />{t('{solutionsCount} ukończyło', { solutionsCount: room.solutionsCount })}</span>
    </>
  );

  const next = !isSolved && allTasksDone
    ? { label: finishingRoom ? t('Kończenie pokoju…') : t('Ukończ pokój'), disabled: finishingRoom, primary: true, onClick: () => void handleCompleteRoom() }
    : !lastTask
      ? { label: t('Dalej'), disabled: !task.completed && !preview, primary: task.completed, onClick: () => setActiveTask(taskIndex + 1) }
      : finish;

  return (
    <RoomFrame nav={{ ...nav, meta: roomMeta, ...(wide ? { progress: undefined } : { steps: { items: steps, current: taskIndex, onSelect: setActiveTask } }) }} label={t('Pokój z zadaniami')} className="room-frame--reader" mascot={bit}
      footer={
        <RoomFooterBar
          progress={{
            steps,
            list: !wide,
            listHeader: roomMeta,
            current: taskIndex,
            unit: t('Zadanie'),
            listLabel: t('Lista zadań'),
            onSelect: setActiveTask,
          }}
          title={task.title}
          back={{ label: t('Wstecz'), disabled: taskIndex === 0, onClick: () => setActiveTask(taskIndex - 1) }}
          next={next}
        />
      }>
      {previewBanner}
      <div className="room-reader-shell" ref={readerRef}>
        {wide && <RoomTaskList steps={steps} current={taskIndex} onSelect={setActiveTask}
          collapsed={taskListCollapsed} onToggle={() => setTaskListCollapsed(!taskListCollapsed)} />}
        <div className="room-reader">
          <h1 className="sr-only">{room.title}</h1>
          <article key={task.id} className="room-reader-article" aria-labelledby={titleId}>
            <h2 className="room-title" id={titleId}>{String(taskIndex + 1).padStart(2, '0')}. {task.title}</h2>
            {taskIndex === 0 && room.description && (
              <div className="room-prose room-intro"><p style={{ whiteSpace: 'pre-line' }}>{room.description}</p></div>
            )}
            {taskIndex === 0 && fileBlock}
            <div className="room-prose task-content" dangerouslySetInnerHTML={{ __html: sanitizeTaskContent(task.content) }} />
            {task.question || task.requiresAnswer ? (
              <form className={`room-question${task.completed ? ' is-done' : ''}`} onSubmit={(e) => handleTaskSubmit(e, task.id)}>
                <p className="room-question-label">
                  {task.completed ? <Check aria-hidden="true" /> : flagTask ? <Flag aria-hidden="true" /> : <HelpCircle aria-hidden="true" />}
                  {task.completed ? t('Zaliczone') : flagTask ? t('Flaga') : t('Pytanie')}
                </p>
                <label className="room-question-text" htmlFor={answerId}>{flagTask ? t('Wpisz znalezioną flagę dokładnie tak, jak ją widzisz.') : task.question}</label>
                <div className="room-field">
                  <input
                    id={answerId}
                    type="text"
                    autoComplete="off"
                    spellCheck={room.roomType === 'CTF' ? false : undefined}
                    className={`room-input${task.completed ? ' is-done' : ''}`}
                    placeholder={task.completed ? t('Ukończono') : room.roomType === 'CTF' ? 'HACK{...}' : t('Twoja odpowiedź...')}
                    value={task.completed ? '' : (taskAnswers[task.id] || '')}
                    onChange={(e) => { setTaskAnswers(prev => ({ ...prev, [task.id]: e.target.value })); if (taskFeedback?.status === 'error') setTaskFeedback(null); }}
                    aria-invalid={taskFeedback?.taskId === task.id && taskFeedback.status === 'error' ? true : undefined}
                    disabled={task.completed || pendingTask !== null || answersBlocked}
                  />
                  <button type="submit" className="room-btn room-btn--primary" disabled={task.completed || pendingTask !== null || answersBlocked}>
                    {task.completed ? t('Poprawne') : t('Sprawdź')}
                  </button>
                </div>
                {(!task.completed && retryNotice) || feedback}
              </form>
            ) : (
              <form className={`room-question${task.completed ? ' is-done' : ''}`} onSubmit={(event) => void handleTaskSubmit(event, task.id)}>
                <p className="room-question-label">
                  {task.completed ? <Check aria-hidden="true" /> : <BookOpen aria-hidden="true" />}
                  {task.completed ? t('Zaliczone') : t('Do przeczytania')}
                </p>
                <p className="room-note">{t('Gdy skończysz czytać, oznacz zadanie jako przeczytane.')}</p>
                <button type="submit" className="room-btn room-btn--primary" disabled={task.completed || pendingTask !== null}>
                  {task.completed ? t('Przeczytano') : t('Oznacz jako przeczytane')}
                </button>
                {feedback}
              </form>
            )}
            {hintsBlock}
          </article>
        </div>
      </div>
      {modals}
    </RoomFrame>
  );
};

export default function RoomPage({ preview = false }: { preview?: boolean }) {
  const { id } = useParams();
  const { sessionKey } = useAuth();
  return <RoomContent preview={preview} key={JSON.stringify([id, sessionKey])} />;
}
