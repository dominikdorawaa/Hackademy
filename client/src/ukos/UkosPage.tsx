import { locale, t } from '../i18n';
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Check, ChevronLeft, ChevronRight, Lightbulb, Lock, TerminalSquare } from "lucide-react";
import RoomFrame from "../components/room/RoomFrame";
import { BugReportButton } from "../components/bugReport/BugReportButton";
import RoomFooterBar from "../components/room/RoomFooterBar";
import RoomSplit from "../components/room/RoomSplit";
import "../components/room/room.css";
import "../components/learn/learn.css";
import DyzurZeroBanner from "../components/learn/DyzurZeroBanner";
import PathRail, { type RailStep } from "../components/learn/PathRail";
import { useAuth } from "../context/AuthContext";
import { useWorkshop } from "../prototypes/ukos/useWorkshop";
import { lessons, upcomingLabs } from "./content";
import { useCourse } from "./useCourse";
import "@xterm/xterm/css/xterm.css";
import "./ukos.css";

type Course = ReturnType<typeof useCourse>;

const megabytes = (bytes: number) =>
  (bytes / 1_000_000).toLocaleString(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

function BootProgress({
  download,
}: {
  download: { loaded: number; total: number } | null;
}) {
  const known = download !== null && download.total > 0;
  const downloading = known && download.loaded < download.total;
  const percent = known
    ? Math.min(100, Math.floor((download.loaded / download.total) * 100))
    : 0;
  const title = !known
    ? t('Przygotowanie terminala')
    : downloading
      ? t('Pobieranie Linuksa')
      : t('Uruchamianie systemu');
  return (
    <div className="zero-start zero-boot">
      <div>
        <TerminalSquare aria-hidden="true" />
        <h2>{title}</h2>
        <p aria-live="polite">
          {downloading
            ? t('Pobrano {loaded} z {total} MB', { loaded: megabytes(download.loaded), total: megabytes(download.total) })
            : known
              ? t('Pliki są gotowe. System startuje, to potrwa kilka sekund.')
              : t('Łączymy się z obrazem systemu.')}
        </p>
        <div
          className={`zero-boot-meter${downloading ? "" : " is-waiting"}`}
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={downloading ? percent : undefined}
        >
          <span
            style={downloading ? { transform: `scaleX(${percent / 100})` } : undefined}
          />
        </div>
        {downloading && <strong className="zero-boot-percent">{percent}%</strong>}
      </div>
    </div>
  );
}

function Workshop({
  course,
  account,
  onExit,
}: {
  course: Course;
  account: string;
  onExit: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const lessonScroll = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [hintState, setHintState] = useState({ step: -1, count: 0 });
  const [reading, setReading] = useState<number | null>(null);
  const [reset, setReset] = useState(false);
  const [exiting, setExiting] = useState(false);
  const workshop = useWorkshop(container, {
    account,
    variant: "lab",
    initialStep: course.completed,
    onProgress: course.progress,
  });
  const current = Math.max(course.completed, workshop.step);
  const selected = reading ?? Math.min(current, lessons.length - 1);
  const lesson = lessons[selected];
  const hintCount = hintState.step === selected ? hintState.count : 0;
  const finished = current >= lessons.length && reading === null;
  const last = lessons.length - 1;

  useEffect(() => {
    if (exiting && workshop.status === "stopped") onExit();
  }, [exiting, workshop.status, onExit]);

  useEffect(() => {
    lessonScroll.current?.scrollTo?.({ top: 0 });
  }, [selected, finished]);

  const leave = () => {
    if (workshop.status === "stopped") onExit();
    else {
      setExiting(true);
      workshop.stop();
    }
  };

  const select = (index: number) => {
    setReading(index === current ? null : index);
    setHintState({ step: -1, count: 0 });
  };

  const status =
    workshop.status === "ready"
      ? t('Linux gotowy')
      : workshop.status === "booting"
        ? t('Uruchamianie Linuksa')
        : workshop.status === "paused"
          ? t('Warsztat wstrzymany')
          : t('Twój terminal');

  const lessonPane = (
    <section className="room-pane zero-lesson-pane" aria-labelledby={titleId}>
      <div className="room-pane-tab">
        <span>
          <BookOpen aria-hidden="true" />
          {t('Ćwiczenie')}
        </span>
      </div>
      <div className="room-pane-scroll" ref={lessonScroll}>
        {(course.error || course.storageError) && (
          <div className="room-alert" role="alert">
            <p>{course.error || course.storageError}</p>
            <p>
              {t('Ćwiczenia działają bez połączenia. Postęp trafi na konto, gdy serwer będzie znów dostępny.')}
            </p>
            <button
              className="room-btn room-btn--small"
              disabled={course.syncing}
              onClick={() => void course.sync()}
            >
              {t('Ponów synchronizację')}
            </button>
          </div>
        )}
        {finished ? (
          <article>
            <p className="room-kicker is-done">{t('Laboratorium 1 ukończone')}</p>
            <h1 className="room-title" id={titleId}>
              {t('Stanowisko gotowe.')}
            </h1>
            <div className="room-prose">
              <p>
                {t('Potrafisz już odnaleźć pliki, uporządkować je i zostawić wiadomość zespołowi. Możesz dalej ćwiczyć w terminalu albo wrócić do mapy kursu.')}
              </p>
            </div>
          </article>
        ) : (
          <article key={selected}>
            <p className={`room-kicker${selected < current ? " is-done" : ""}`}>
              {t('Krok {value} z {count}', { value: selected + 1, count: lessons.length })}
              {selected < current ? t(' · ukończony') : ""}
            </p>
            <h1 className="room-title" id={titleId}>
              {lesson.title}
            </h1>
            <div className="room-prose">
              <p>{lesson.intro}</p>
            </div>
            <div className="room-callout">
              <strong className="room-callout-title">{t('Twoje zadanie')}</strong>
              <p>{lesson.task}</p>
              {"targets" in lesson && (
                <ul className="zero-task-paths" aria-label={t('Wymagane katalogi')}>
                  {lesson.targets.map((path) => (
                    <li key={path}>
                      <code>{path}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {selected === current && (
              <>
                <p className="room-note">
                  {t('Po poprawnym wykonaniu zadanie zaliczy się automatycznie. Pracuj nad bieżącym krokiem.')}
                </p>
                {hintCount < lesson.hints.length && (
                  <button
                    className="room-btn room-btn--small"
                    onClick={() =>
                      setHintState({
                        step: selected,
                        count: Math.min(hintCount + 1, lesson.hints.length),
                      })
                    }
                  >
                    <Lightbulb aria-hidden="true" />
                    {t('Podpowiedź')}
                  </button>
                )}
                {hintCount > 0 && (
                  <ol className="zero-hints" aria-label={t('Podpowiedzi')}>
                    {lesson.hints.slice(0, hintCount).map((hint, index) => (
                      <li className="room-hint" key={hint}>
                        <span className="room-hint-mark" aria-hidden="true">
                          {index + 1}
                        </span>
                        <p>{hint}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
            {reading !== null && (
              <button
                className="room-btn room-btn--small"
                onClick={() => select(current)}
              >
                {t('Wróć do bieżącego zadania')}
              </button>
            )}
          </article>
        )}
      </div>
    </section>
  );

  const terminalPane = (
    <section className="room-pane zero-terminal-pane" aria-label="Terminal">
      <div className="room-pane-tab">
        <span className="zero-terminal-status">
          <i data-ready={workshop.status === "ready"} aria-hidden="true" />
          {status}
        </span>
        <span>{t('Bash · Alpine Linux')}</span>
      </div>
      <div className="zero-terminal-stage">
        <div
          ref={container}
          className="zero-terminal"
          aria-label={t('Terminal Linuksa')}
        />
        {workshop.status === "stopped" && (
          <div className="zero-start">
            <div>
              <TerminalSquare aria-hidden="true" />
              <h2>{t('Zajmij stanowisko')}</h2>
              <p>
                {t('Pierwszy start pobierze około 25 MB. Pliki są przechowywane w tej przeglądarce.')}
              </p>
              <button
                className="room-btn room-btn--primary"
                onClick={() => {
                  setHintState({ step: -1, count: 0 });
                  void workshop.start();
                }}
              >
                {t('Uruchom terminal')}
              </button>
            </div>
          </div>
        )}
        {workshop.status === "booting" && <BootProgress download={workshop.download} />}
      </div>
      {(workshop.error || workshop.warning) && (
        <p className="zero-terminal-alert" role="alert">
          {workshop.error || workshop.warning}
        </p>
      )}
      <div className="zero-terminal-toolbar">
        <span>
          {workshop.saved
            ? t('Pliki zapisane lokalnie o {time}', { time: new Date(workshop.saved.savedAt).toLocaleTimeString(locale) })
            : workshop.status === "booting"
              ? t('Pierwszy start wymaga pobrania obrazu.')
              : t('W nano zapisuj przez Ctrl+O, Enter. Wyjście: Ctrl+X.')}
        </span>
        <div>
          <button
            className="room-btn room-btn--small"
            disabled={workshop.status !== "ready"}
            onClick={() => workshop.send({ type: "save" })}
          >
            {t('Zapisz pliki')}
          </button>
          <button
            className="room-btn room-btn--small"
            disabled={!["ready", "paused"].includes(workshop.status)}
            onClick={() =>
              workshop.send({
                type: "pause",
                paused: workshop.status === "ready",
              })
            }
          >
            {workshop.status === "paused" ? t('Wznów') : t('Pauza')}
          </button>
          <button
            className="room-btn room-btn--small"
            disabled={exiting}
            onClick={leave}
          >
            {exiting ? t('Zapisywanie…') : t('Zapisz i wróć')}
          </button>
        </div>
      </div>
      <div className="zero-terminal-reset">
        {!reset ? (
          <>
            <button
              className="zero-link-button"
              disabled={!workshop.canReset}
              onClick={() => setReset(true)}
            >
              {t('Odtwórz pliki bieżącego kroku')}
            </button>
            <span>
              {t('Zapis plików dotyczy tej przeglądarki. Niezapisany bufor nano nie wróci po odświeżeniu.')}
            </span>
          </>
        ) : (
          <>
            <p>
              {t('Twoje pliki zostaną usunięte. Przywrócimy początek bieżącego kroku. Zaliczenia pozostaną.')}
            </p>
            <div>
              <button
                className="room-btn room-btn--small"
                onClick={() => {
                  workshop.send({ type: "reset" });
                  setReset(false);
                }}
              >
                {t('Odtwórz warsztat')}
              </button>
              <button
                className="room-btn room-btn--small"
                onClick={() => setReset(false)}
              >
                {t('Anuluj')}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );

  return (
    <RoomFrame
      label={t('Warsztat ćwiczeń')}
      className="room-frame--split room-frame--panels zero-room"
      mascot={{ successCount: course.successCount, paused: reset }}
      nav={{
        back: {
          title: t('Dyżur Zero'),
          label: t('Wróć do Dyżuru Zero'),
          onClick: leave,
          disabled: exiting,
        },
        title: t('Laboratorium 1: Odnajdź się w terminalu'),
        action: <BugReportButton className="room-nav-report" context={{ source: "LAB", lessonId: lesson.id }} />,
        progress: {
          value: Math.min(current, lessons.length),
          max: lessons.length,
          label: t('Postęp ćwiczeń'),
        },
      }}
      footer={
        <RoomFooterBar
          progress={{
            steps: lessons.map((item, index) => ({
              key: item.id,
              title: item.title,
              done: index < current,
              locked: index > current,
            })),
            current: selected,
            unit: t('Krok'),
            listLabel: t('Kroki laboratorium'),
            onSelect: select,
          }}
          title={finished ? t('Laboratorium ukończone') : lesson.title}
          back={{
            label: t('Wstecz'),
            disabled: selected === 0 && !finished,
            onClick: () => select(finished ? last : selected - 1),
          }}
          next={
            finished
              ? {
                  label: t('Zakończ dyżur'),
                  onClick: leave,
                  disabled: exiting,
                  primary: true,
                }
              : {
                  label: t('Dalej'),
                  disabled: selected >= current,
                  primary: selected < current,
                  onClick: () => select(selected + 1),
                }
          }
        />
      }
    >
      <RoomSplit start={lessonPane} end={terminalPane} initial={0.4} />
    </RoomFrame>
  );
}

function CoursePage({ account, sessionKey }: { account: string; sessionKey: string }) {
  const course = useCourse(account, sessionKey);
  const [working, setWorking] = useState(false);
  const [desktop, setDesktop] = useState(
    () => matchMedia("(min-width: 1000px) and (pointer: fine)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(min-width: 1000px) and (pointer: fine)");
    const change = () => setDesktop(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  const finished = course.completed === lessons.length;
  if (desktop && working)
    return (
      <Workshop
        account={account}
        course={course}
        onExit={() => setWorking(false)}
      />
    );
  const steps: RailStep[] = lessons.map((_, index) =>
    index < course.completed ? "done" : index === course.completed ? "current" : "todo",
  );
  const nextLesson = finished ? null : lessons[course.completed];
  return (
    <div className="room-tokens learn-page zero-course">
      <Link className="learn-back" to="/learn">
        <ChevronLeft aria-hidden="true" />
        {t('Wszystkie ścieżki')}
      </Link>
      <header className="zero-hero">
        <DyzurZeroBanner className="zero-hero-art px-frame">
          <div className="zero-hero-copy">
            <p className="zero-kicker">
              <TerminalSquare aria-hidden="true" />
              {t('Interaktywny kurs Linuksa')}
            </p>
            <h1 className="learn-title">{t('Dyżur Zero')}</h1>
          </div>
        </DyzurZeroBanner>
        <div className="zero-hero-text">
          <p className="zero-hero-lead">{t('Twój pierwszy dzień po stronie terminala.')}</p>
          <p>
            {t('Przejmij stanowisko zespołu Hackademy. Poznaj Linuksa i uporządkuj dokumenty po poprzedniej zmianie.')}
          </p>
        </div>
      </header>
      <div className="zero-status" role="status">
        <span className={course.synchronized && !course.syncing ? "is-synced" : undefined}>
          {course.syncing
            ? t('Synchronizacja postępu…')
            : course.synchronized
              ? t('Postęp zapisany na koncie')
              : t('Postęp czeka na synchronizację')}
        </span>
        <span>{t('Pliki zostają w tej przeglądarce. Kurs nie daje XP do rankingu.')}</span>
      </div>
      {(course.error || course.storageError) && (
        <div className="room-alert zero-alert" role="alert">
          <p>{course.error || course.storageError}</p>
          <p>
            {t('Ćwiczenia działają bez połączenia. Postęp trafi na konto, gdy serwer będzie znów dostępny.')}
          </p>
          <button
            type="button"
            className="room-btn room-btn--small"
            disabled={course.syncing}
            onClick={() => void course.sync()}
          >
            {t('Ponów synchronizację')}
          </button>
        </div>
      )}
      {!desktop && (
        <p className="room-alert zero-alert">
          {t('Na tym ekranie możesz przeglądać postęp. Do pracy w terminalu użyj komputera z klawiaturą i większym ekranem.')}
        </p>
      )}
      {finished && (
        <section className="zero-success px-frame">
          <p className="zero-kicker">{t('Laboratorium 1 ukończone')}</p>
          <h2>{t('Dyżur przekazany. Dobra robota.')}</h2>
          <p>
            {t('Wszystkie ćwiczenia Laboratorium 1 są ukończone i zapisane na Twoim koncie. Kolejne laboratoria są w przygotowaniu.')}
          </p>
        </section>
      )}
      <section className="zero-lab px-frame" aria-labelledby="zero-lab-title">
        <div className="zero-lab-main">
          <div className="zero-lab-head">
            <span className="zero-lab-num" aria-hidden="true">01</span>
            <div>
              <p className="zero-lab-state">
                {t('Laboratorium 1')}
                {finished && (
                  <span className="room-chip room-chip--done">
                    <Check aria-hidden="true" />
                    {t('Ukończone')}
                  </span>
                )}
              </p>
              <h2 id="zero-lab-title">{t('Odnajdź się w terminalu')}</h2>
            </div>
          </div>
          <p className="zero-lab-desc">
            {t('Pliki po poprzedniej zmianie czekają na uporządkowanie. Ćwiczenia przeprowadzą Cię od pierwszego pwd do uporządkowanego archiwum.')}
          </p>
          <div className="zero-tags">
            <span className="room-chip">{t('{count} kroków', { count: lessons.length })}</span>
            <span className="room-chip">{t('Bash i nano')}</span>
          </div>
          <PathRail steps={steps} label={t('Ukończone kroki Lab 1')} className="zero-lab-rail" />
          <p className="zero-lab-count">
            <span>
              <strong>{t('{part} z {total}', { part: course.completed, total: lessons.length })}</strong> {t('ćwiczeń ukończonych')}
            </span>
            {nextLesson && <span>{t('Następny krok: {title}', { title: nextLesson.title })}</span>}
          </p>
        </div>
        <div className="zero-lab-actions">
          <button
            type="button"
            className="room-btn room-btn--primary"
            disabled={!desktop}
            onClick={() => setWorking(true)}
          >
            {finished
              ? t('Wróć do ćwiczeń')
              : course.completed
                ? t('Kontynuuj ćwiczenia')
                : t('Rozpocznij dyżur')}
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </section>
      <section className="zero-roadmap" aria-labelledby="zero-roadmap-title">
        <div className="zero-roadmap-head">
          <h2 id="zero-roadmap-title">{t('Kolejne dyżury')}</h2>
          <p>{t('W przygotowaniu. Otworzą się tutaj, gdy będą gotowe.')}</p>
        </div>
        <ol>
          {upcomingLabs.map((title, index) => (
            <li key={title} className="px-frame">
              <span className="zero-roadmap-num" aria-hidden="true">
                {String(index + 2).padStart(2, "0")}
              </span>
              <h3>{title}</h3>
              <span className="zero-roadmap-lock">
                <Lock aria-hidden="true" />
                {t('Wkrótce')}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function UkosPage() {
  const { user, sessionKey } = useAuth();
  return user && sessionKey ? (
    <CoursePage key={user.username} account={user.username} sessionKey={sessionKey} />
  ) : null;
}
