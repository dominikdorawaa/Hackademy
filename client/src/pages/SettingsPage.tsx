import { t } from '../i18n';
import LanguageLink from '../components/LanguageLink';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useClerk, useReverification, useUser } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SAVE_ERROR, useNotificationPreferences } from '../context/NotificationPreferencesContext';
import * as userApi from '../services/userApi';
import type { NotificationPreferences } from '../services/userApi';
import type { DashboardUser } from '../types/api';
import type { ApiResponse } from '../services/http';
import './SettingsPage.css';
import { LoadingSkeleton, Skeleton } from '../components/common/Skeleton';
import { Play } from 'lucide-react';
import { ArrowsDownUp, Bell, CaretDown, ChatCircleText, Desktop, PaintBrush, PersonSimpleRun, ShieldCheck, SpeakerHigh, Sword, UserCircle } from '@phosphor-icons/react';
import { ArenaRunner } from '../components/arena/ArenaLoader';
import InvitationCard from '../components/InvitationCard';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { Icon } from '@phosphor-icons/react';
import { useUsernameChange, validateUsername } from '../hooks/useUsernameChange';
import { chooseVariant, playSound, selectedVariant, soundVariants, unlockAudio } from '../lib/notificationSounds';
import type { AnySoundEvent, GameSoundEvent, SoundEvent } from '../lib/notificationSounds';
import { USERNAME_MAX } from '../lib/username';
import { getActivitySharing, saveActivitySharing } from '../services/presenceApi';
import { DeleteAccountDialog } from '../components/settings/DeleteAccountDialog';
import { rememberAccountDeleted } from '../lib/accountDeletion';
import { toast } from '../components/common/toast';

const sections: Record<'account' | 'notifications' | 'appearance' | 'security', { title: string; description: string; icon: Icon }> = {
  account: { title: t('Konto'), description: t('Dane logowania i profil publiczny.'), icon: UserCircle },
  notifications: { title: t('Powiadomienia'), description: t('Wybierz, o czym i jak chcesz się dowiadywać.'), icon: Bell },
  appearance: { title: t('Wygląd'), description: t('Motyw i animacje dopasowane do Ciebie.'), icon: PaintBrush },
  security: { title: t('Bezpieczeństwo'), description: t('Zadbaj o dostęp do swojego konta.'), icon: ShieldCheck },
};
type Section = keyof typeof sections;

const soundEvents: SoundEvent[] = ['friendRequests', 'challenges', 'matchFound', 'friendOnline'];
const gameSoundEvents: GameSoundEvent[] = ['arenaCorrect', 'arenaWrong', 'arenaTick', 'arenaWin', 'arenaLoss', 'arenaDraw',
  'taskSolved', 'roomCompleted', 'learningError'];
const eventNames: Record<AnySoundEvent, string> = {
  friendRequests: t('Zaproszenie do znajomych'), challenges: t('Wyzwanie w Arenie'), matchFound: t('Znaleziony mecz'), friendOnline: t('Znajomy online'),
  arenaCorrect: t('Arena: dobra odpowiedź'), arenaWrong: t('Arena: zła odpowiedź'), arenaTick: t('Arena: ostatnie sekundy'),
  arenaWin: t('Arena: wygrana'), arenaLoss: t('Arena: przegrana'), arenaDraw: t('Arena: remis'),
  taskSolved: t('Nauka: zaliczone zadanie'), roomCompleted: t('Nauka: ukończony pokój'), learningError: t('Nauka: zła odpowiedź lub flaga'),
};
type Channel = 'bell' | 'toast' | 'sound' | 'system';
type Topic = SoundEvent | 'friendOnlineBell';
const channelInfo: Record<Channel, { label: string; icon: Icon }> = {
  bell: { label: t('Dzwonek'), icon: Bell }, toast: { label: t('Komunikat'), icon: ChatCircleText },
  sound: { label: t('Dźwięk'), icon: SpeakerHigh }, system: { label: t('Systemowe'), icon: Desktop },
};
const topicChannels: Record<Topic, Channel[]> = {
  friendRequests: ['bell', 'toast', 'sound', 'system'], challenges: ['bell', 'toast', 'sound', 'system'], matchFound: ['sound', 'system'],
  friendOnline: ['toast', 'sound', 'system'], friendOnlineBell: ['bell'],
};

function channelActive(channel: Channel, preferences: NotificationPreferences, systemAllowed: boolean) {
  if (channel === 'sound') return preferences.sound;
  if (channel === 'system') return preferences.browserNotifications && systemAllowed;
  return true;
}

function ChannelChips({ topic, preferences, systemAllowed }: { topic: Topic; preferences: NotificationPreferences; systemAllowed: boolean }) {
  const enabled = preferences[topic];
  return <ul className="settings-channels" aria-label={t('Gdzie to zobaczysz')}>{topicChannels[topic].map(channel => {
    const active = enabled && channelActive(channel, preferences, systemAllowed);
    const ChannelIcon = channelInfo[channel].icon;
    return <li key={channel} data-active={active}><ChannelIcon size={16} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
      {channelInfo[channel].label}{!active && <span className="sr-only"> {t('(wyłączone)')}</span>}</li>;
  })}</ul>;
}

function NotificationPreview({ ownName, ownAvatar }: { ownName?: string; ownAvatar?: DashboardUser['avatar'] }) {
  return <div className="settings-preview-strip">
    <figure><figcaption>{t('Zaproszenie do znajomych')}</figcaption>
      <div inert><InvitationCard kind="friend" actor="ola_sec" /></div></figure>
    <figure><figcaption>{t('Wyzwanie w Arenie')}</figcaption>
      <div inert><InvitationCard kind="challenge" actor="kuba_root" elo={812} ownName={ownName} ownAvatar={ownAvatar} /></div></figure>
    <p className="settings-preview-note">{t('Zaproszenie widać w rogu ekranu przez 5 sekund, wyzwanie przez 15. Najechanie na komunikat wstrzymuje odliczanie, a potem zostaje on w dzwonku.')}</p>
  </div>;
}

async function responseError(response: ApiResponse<unknown>, fallback: string, passMessage = false) {
  if (response.status === 401) return t('Sesja wygasła. Zaloguj się ponownie.');
  try {
    const body = await response.json() as Record<string, unknown>;
    if (passMessage && typeof body.message === 'string' && response.status !== 500) return body.message;
    if (body.message === 'Incorrect current password') return t('Obecne hasło jest nieprawidłowe.');
    if (typeof body.newUsername === 'string') return `${body.newUsername}.`;
  } catch { return fallback; }
  return fallback;
}

function SettingRow({ title, description, extra, children }: { title: string; description: string; extra?: ReactNode; children: ReactNode }) {
  return <div className="settings-row"><div className="settings-row-text"><h4>{title}</h4><p>{description}</p>{extra}</div><div className="settings-control">{children}</div></div>;
}

function SettingsGroup({ id, title, danger, children }: { id: string; title: string; danger?: boolean; children: ReactNode }) {
  return <section className={danger ? 'settings-group settings-group-danger' : 'settings-group'} aria-labelledby={`settings-group-${id}`}>
    <h3 id={`settings-group-${id}`} className="settings-group-title">{title}</h3>
    <div className="settings-panel">{children}</div>
  </section>;
}

function Switch({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  return <button type="button" className="settings-switch" role="switch" aria-label={label} aria-checked={checked}
    disabled={disabled} onClick={() => onChange(!checked)}><span /></button>;
}

export default function SettingsPage() {
  const { user, sessionKey, logout } = useAuth();
  const { theme, setPreference, reducedMotion, setReducedMotion } = useTheme();
  const calmMotion = useReducedMotion();
  const { preferences, loaded, saving, error: preferenceError, reload, update } = useNotificationPreferences();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const requestedSection = search.get('section');
  const section: Section = requestedSection && Object.hasOwn(sections, requestedSection) ? requestedSection as Section : 'account';
  const [account, setAccount] = useState<DashboardUser | null>(null);
  const [accountError, setAccountError] = useState('');
  const [accountAttempt, setAccountAttempt] = useState(0);
  const [username, setUsername] = useState(user?.username ?? '');
  const { openUserProfile } = useClerk();
  const { isLoaded: clerkLoaded, user: clerkUser } = useUser();
  const [busy, setBusy] = useState<'permission' | null>(null);
  const { change: changeUsername, changing: renaming } = useUsernameChange();
  const [nameError, setNameError] = useState('');
  const activeToken = useRef(sessionKey);
  useLayoutEffect(() => { activeToken.current = sessionKey; }, [sessionKey]);
  const notificationsSupported = 'Notification' in window && window.isSecureContext;
  const systemAllowed = notificationsSupported && Notification.permission === 'granted';
  const matchFoundSilent = !preferences.sound && !(preferences.browserNotifications && systemAllowed);
  const [sharing, setSharing] = useState<boolean | null>(null);
  const [savingSharing, setSavingSharing] = useState(false);
  const [sharingFailed, setSharingFailed] = useState(false);
  const [sharingAttempt, setSharingAttempt] = useState(0);
  const [variants, setVariants] = useState(() => Object.fromEntries([...soundEvents, ...gameSoundEvents]
    .map(event => [event, selectedVariant(event).id])) as Record<AnySoundEvent, string>);

  useEffect(() => {
    if (!sessionKey) return;
    const controller = new AbortController();
    setSharingFailed(false);
    getActivitySharing({ sessionKey }, controller.signal)
      .then(async response => {
        if (!response.ok) throw new Error();
        setSharing((await response.json()).enabled);
      })
      .catch(() => { if (!controller.signal.aborted) setSharingFailed(true); });
    return () => controller.abort();
  }, [sessionKey, sharingAttempt]);

  const reverified = useRef(false);
  const sendDeletion = useReverification(async (password?: string) => {
    const response = await userApi.deleteAccount(password, { sessionKey }, reverified.current);
    if (response.status !== 403) return response;
    const hint = await response.clone().json().catch(() => null) as { clerk_error?: unknown } | null;
    if (!hint?.clerk_error || reverified.current) return response;
    reverified.current = true;
    return { clerk_error: hint.clerk_error };
  });

  const deleteAccount = async (password?: string) => {
    if (!sessionKey) throw new Error(t('Sesja wygasła. Zaloguj się ponownie.'));
    reverified.current = false;
    const result = await sendDeletion(password);
    if ('clerk_error' in result) throw new Error(t('Nie udało się potwierdzić tożsamości. Spróbuj ponownie.'));
    if (!result.ok) throw new Error(await responseError(result, t('Nie udało się usunąć konta. Spróbuj ponownie.'), true));
    rememberAccountDeleted();
    await logout().catch(() => {});
    navigate('/', { replace: true });
  };

  const changeSharing = async (enabled: boolean) => {
    if (!sessionKey) return;
    setSavingSharing(true);
    try {
      const response = await saveActivitySharing(enabled, { sessionKey });
      if (!response.ok) throw new Error();
      setSharing((await response.json()).enabled);
      toast.success(enabled ? t('Znajomi znów widzą, co robisz.') : t('Znajomi widzą już tylko, czy jesteś online.'));
    } catch {
      toast.error(t('Nie udało się zapisać ustawienia prywatności.'));
    } finally {
      setSavingSharing(false);
    }
  };

  useEffect(() => {
    if (!sessionKey) return;
    const controller = new AbortController();
    setAccount(null);
    setAccountError('');
    void (async () => {
      try {
        const response = await userApi.getCurrentUser({ sessionKey }, controller.signal);
        if (!response.ok) throw new Error(await responseError(response, t('Nie udało się pobrać danych konta.')));
        const data = await response.json();
        if (!controller.signal.aborted) { setAccount(data); setUsername(data.username); }
      } catch (error) {
        if (!controller.signal.aborted) setAccountError(error instanceof Error ? error.message : t('Nie udało się pobrać danych konta.'));
      }
    })();
    return () => controller.abort();
  }, [sessionKey, accountAttempt]);

  const selectSection = (next: Section) => {
    const parameters = new URLSearchParams(search);
    parameters.set('section', next);
    setSearch(parameters);
  };

  const unchangedName = !account || username.trim() === account.username;
  const typedNameProblem = unchangedName ? null : validateUsername(username);
  const nameProblem = nameError || typedNameProblem;

  const changeName = async (event: FormEvent) => {
    event.preventDefault();
    setNameError('');
    const result = await changeUsername(username);
    if (!result) return;
    if (!result.ok) { setNameError(result.error); return; }
    setAccount(previous => previous && { ...previous, username: result.username });
    toast.success(t('Nazwa użytkownika została zmieniona.'));
  };

  const changeNotification = async (key: keyof NotificationPreferences, value: boolean) => {
    if (key === 'browserNotifications' && value) {
      if (!notificationsSupported) return;
      setBusy('permission');
      try {
        const permission = await Notification.requestPermission();
        if (activeToken.current !== sessionKey) return;
        if (permission !== 'granted') {
          toast.error(t('Przeglądarka nie udzieliła zgody. Możesz ją zmienić w ustawieniach uprawnień tej strony.'));
          return;
        }
      } catch {
        toast.error(t('Nie udało się uzyskać zgody na powiadomienia w tej przeglądarce.'));
        return;
      } finally { setBusy(null); }
    }
    const result = await update(key, value);
    if (result === 'saved') toast.success(t('Preferencje zostały zapisane.'));
    else if (result === 'failed') toast.error(SAVE_ERROR);
  };
  const previewSound = async (event: AnySoundEvent, game: boolean) => {
    if (!await unlockAudio() || !playSound(event)) {
      toast.error(t('Ta przeglądarka nie odtwarza dźwięków na tej stronie.'));
      return;
    }
    const enabled = game ? preferences.gameSounds : preferences.sound;
    if (!enabled) toast.info(t('Tak brzmi ten sygnał. Włącz „{value}”, aby grał przy prawdziwych zdarzeniach.', { value: game ? t('Dźwięki gry') : t('Dźwięk') }));
  };
  const soundPicker = (events: (AnySoundEvent)[], game: boolean) => <details className="settings-sounds">
    <summary>{t('Wybierz sygnały')}<CaretDown size={14} aria-hidden="true" /></summary>
    <ul className="settings-sound-list" aria-label={game ? t('Dźwięki gry do odsłuchania') : t('Sygnały do odsłuchania')}>{events.map(event => <li key={event}>
      <span>{eventNames[event]}</span>
      <select aria-label={t('Wariant sygnału: {value}', { value: eventNames[event] })} value={variants[event]} onChange={change => {
        chooseVariant(event, change.target.value);
        setVariants(previous => ({ ...previous, [event]: change.target.value }));
        void previewSound(event, game);
      }}>{soundVariants[event].map(variant => <option key={variant.id} value={variant.id}>{variant.name}</option>)}</select>
      <button type="button" className="settings-button settings-button-small" aria-label={t('Odtwórz próbnie: {value}', { value: eventNames[event] })}
        onClick={() => void previewSound(event, game)}><Play size={14} aria-hidden="true" />{t('Odtwórz')}</button>
    </li>)}</ul></details>;

  const previewNotification = async () => {
    if (!notificationsSupported) return;
    let permission = Notification.permission;
    if (permission === 'default') {
      setBusy('permission');
      try { permission = await Notification.requestPermission(); } catch { permission = 'denied'; } finally { setBusy(null); }
      if (activeToken.current !== sessionKey) return;
    }
    if (permission !== 'granted') {
      toast.error(t('Przeglądarka blokuje powiadomienia z Hackademy. Zezwól na nie w ustawieniach strony (ikona obok adresu).'));
      return;
    }
    try {
      const notification = new Notification(t('Próbne powiadomienie Hackademy'), { body: t('Tak zobaczysz zaproszenie, wyzwanie albo znaleziony mecz, gdy Hackademy jest w tle.') });
      notification.onerror = () => toast.error(t('System nie wyświetlił powiadomienia. Sprawdź, czy ustawienia systemu pozwalają przeglądarce pokazywać powiadomienia.'));
    } catch {
      toast.error(t('Nie udało się wyświetlić powiadomienia na tym urządzeniu.'));
      return;
    }
    toast.success(preferences.browserNotifications
      ? t('Wysłano próbne powiadomienie. Jeśli go nie widzisz, wyłącz tryb „Nie przeszkadzać” i sprawdź, czy system pozwala przeglądarce pokazywać powiadomienia.')
      : t('Wysłano próbne powiadomienie. Włącz przełącznik, aby dostawać je przy prawdziwych zdarzeniach.'));
  };

  const notificationSwitch = (key: keyof NotificationPreferences, label: string, unavailable = false) => !loaded && !preferenceError
    ? <Skeleton width={44} height={26} radius={20} />
    : <Switch label={label}
    checked={preferences[key]} disabled={!loaded || saving || busy === 'permission' || unavailable}
    onChange={value => void changeNotification(key, value)} />;

  return <div className="hackademy-container settings-page">
    <header className="settings-heading"><h1>{t('Ustawienia')}</h1><p>{t('Twoje konto, powiadomienia i sposób korzystania z Hackademy.')}</p></header>
    <div className="settings-layout">
      <nav className="settings-nav" aria-label={t('Sekcje ustawień')}>{(Object.keys(sections) as Section[]).map(key => {
        const SectionIcon = sections[key].icon;
        return <button key={key} type="button" aria-current={section === key ? 'page' : undefined} onClick={() => selectSection(key)}>
          <SectionIcon size={20} weight={section === key ? 'fill' : 'regular'} aria-hidden="true" />{sections[key].title}</button>;
      })}</nav>
      <section className="settings-content" aria-labelledby="settings-section-title">
        <header className="settings-section-heading"><h2 id="settings-section-title">{sections[section].title}</h2><p>{sections[section].description}</p></header>
        {section === 'account' && <>
          <SettingsGroup id="account" title={t('Dane konta')}>
          {accountError ? <div className="settings-error"><p role="alert">{accountError}</p><button className="settings-button" onClick={() => setAccountAttempt(value => value + 1)}>{t('Spróbuj ponownie')}</button></div>
            : !account ? <LoadingSkeleton label={t('Ładowanie danych konta')} className="settings-form">
              <Skeleton width={140} height={14} tone="raised" />
              <Skeleton height={48} radius={6} tone="raised" />
              <Skeleton width="70%" height={14} tone="raised" />
              <Skeleton width={150} height={48} radius={6} tone="raised" />
            </LoadingSkeleton> : <>
              <form className="settings-row settings-name" noValidate onSubmit={event => void changeName(event)}>
                <div className="settings-row-text"><h4><label htmlFor="settings-username">{t('Nazwa użytkownika')}</label></h4>
                  <p id="settings-username-help">{t('Tak zobaczą Cię inni użytkownicy. Możesz ją też zmienić w edycji profilu.')}</p></div>
                <div className="settings-control settings-name-control">
                  <input id="settings-username" autoComplete="username" value={username} maxLength={USERNAME_MAX} disabled={renaming}
                    aria-invalid={!!nameProblem} aria-describedby={nameProblem ? 'settings-username-error settings-username-help' : 'settings-username-help'}
                    onChange={event => { setUsername(event.target.value); setNameError(''); }} />
                  <button className="settings-button" disabled={renaming || unchangedName || !!typedNameProblem}>{renaming ? t('Zapisywanie…') : t('Zapisz nazwę')}</button>
                  {nameProblem && <p id="settings-username-error" className="settings-field-error" role="alert">{nameProblem}</p>}
                </div>
              </form>
              <SettingRow title={t('Adres e-mail')} description={t('Służy do logowania. Aby go zmienić, dodaj nowy adres, potwierdź go kodem i ustaw jako główny.')}
                extra={<p className="settings-email">{account.email}</p>}>
                <button type="button" className="settings-button" onClick={() => openUserProfile()}>{t('Zmień adres')}</button></SettingRow>
            </>}
          </SettingsGroup>
          <SettingsGroup id="profile" title={t('Profil publiczny')}>
            <SettingRow title={t('Avatar, bio i zainteresowania')} description={t('Personalizacja profilu w jednym miejscu.')}><Link className="settings-button" to="/profile">{t('Edytuj profil')}</Link></SettingRow>
          </SettingsGroup>
          <SettingsGroup id="privacy" title={t('Prywatność')}>
            {sharingFailed && <div className="settings-error"><p role="alert">{t('Nie udało się wczytać ustawienia prywatności.')}</p>
              <button className="settings-button" onClick={() => setSharingAttempt(value => value + 1)}>{t('Spróbuj ponownie')}</button></div>}
            <SettingRow title={t('Pokazuj znajomym, co robię')} description={sharing === false
              ? t('Wyłączone: znajomi widzą tylko, czy jesteś online.')
              : t('Znajomi zobaczą, czy jesteś w pojedynku, w kolejce Areny albo w którym pokoju, a po wyjściu czas ostatniej wizyty.')}>
              <Switch label={t('Pokazuj znajomym, co robię')} checked={sharing ?? true} disabled={sharing === null || savingSharing}
                onChange={value => void changeSharing(value)} /></SettingRow>
          </SettingsGroup>
        </>}
        {section === 'notifications' && <>
          {preferenceError && !loaded && <div className="settings-error"><p role="alert">{preferenceError}</p><button className="settings-button" onClick={reload}>{t('Spróbuj ponownie')}</button></div>}
          {!loaded && !preferenceError && <p role="status" aria-label={t('Ładowanie preferencji')} className="sr-only">{t('Ładowanie preferencji')}</p>}
          <SettingsGroup id="preview" title={t('Tak to wygląda')}>
            <NotificationPreview ownName={account?.username ?? user?.username} ownAvatar={account?.avatar ?? user?.avatar} />
          </SettingsGroup>
          <SettingsGroup id="topics" title={t('O czym chcesz wiedzieć')}>
          <SettingRow title={t('Zaproszenia do znajomych')} description={preferences.friendRequests ? t('Gdy ktoś zaprosi Cię do znajomych.') : t('Wyłączone: zobaczysz je tylko na stronie Znajomi.')}
            extra={<ChannelChips topic="friendRequests" preferences={preferences} systemAllowed={systemAllowed} />}>{notificationSwitch('friendRequests', t('Zaproszenia do znajomych'))}</SettingRow>
          <SettingRow title={t('Wyzwania w Arenie')} description={preferences.challenges ? t('Gdy ktoś wyzwie Cię na pojedynek.') : t('Wyłączone: zobaczysz je tylko w Arenie.')}
            extra={<ChannelChips topic="challenges" preferences={preferences} systemAllowed={systemAllowed} />}>{notificationSwitch('challenges', t('Wyzwania w Arenie'))}</SettingRow>
          <SettingRow title={t('Znaleziony mecz')} description={matchFoundSilent
            ? t('Włącz dźwięk albo powiadomienia systemowe, aby ta opcja miała efekt.')
            : t('Gdy znajdziemy Ci przeciwnika. Mecz i tak otworzy się sam.')}
            extra={<ChannelChips topic="matchFound" preferences={preferences} systemAllowed={systemAllowed} />}>
            {notificationSwitch('matchFound', t('Znaleziony mecz'), matchFoundSilent)}</SettingRow>
          <SettingRow title={t('Znajomi online: komunikat')} description={preferences.friendOnline ? t('Gdy znajomy wejdzie do aplikacji.') : t('Wyłączone: bez komunikatu i sygnału.')}
            extra={<ChannelChips topic="friendOnline" preferences={preferences} systemAllowed={systemAllowed} />}>{notificationSwitch('friendOnline', t('Komunikat o znajomych online'))}</SettingRow>
          <SettingRow title={t('Znajomi online: dzwonek')} description={preferences.friendOnlineBell ? t('Jednorazowo, gdy znajomy wejdzie online.') : t('Wyłączone: bez wpisu w dzwonku.')}
            extra={<ChannelChips topic="friendOnlineBell" preferences={preferences} systemAllowed={systemAllowed} />}>{notificationSwitch('friendOnlineBell', t('Znajomi online w dzwonku'))}</SettingRow>
          </SettingsGroup>
          <SettingsGroup id="channels" title={t('Jak chcesz się dowiadywać')}>
          <SettingRow title={t('Dźwięk')} description={t('Inny sygnał dla każdego zdarzenia, gdy Hackademy jest otwarte.')}
            extra={soundPicker(soundEvents, false)}>{notificationSwitch('sound', t('Dźwięk powiadomień'))}</SettingRow>
          <SettingRow title={t('Dźwięki gry')} description={preferences.gameSounds
            ? t('Odpowiedzi, odliczanie i wynik walki w Arenie oraz postępy w pokojach.')
            : t('Wyłączone: Arena i pokoje grają po cichu.')}
            extra={soundPicker(gameSoundEvents, true)}>{notificationSwitch('gameSounds', t('Dźwięki gry'))}</SettingRow>
          <SettingRow title={t('Powiadomienia systemowe')} description={notificationsSupported
            ? t('Dymek systemu, gdy Hackademy jest w tle.')
            : t('Ta przeglądarka nie obsługuje powiadomień na tej stronie.')}
            extra={notificationsSupported && <button type="button" className="settings-button settings-button-small settings-preview" disabled={busy === 'permission'}
              onClick={() => void previewNotification()}>{t('Wyślij próbne')}</button>}>
            {notificationSwitch('browserNotifications', t('Powiadomienia systemowe'), !notificationsSupported)}</SettingRow>
          {notificationsSupported && preferences.browserNotifications && !systemAllowed && <p className="settings-footnote">{t('Powiadomienia są włączone na koncie, ale ta przeglądarka nie ma zgody. Kliknij „Wyślij próbne”, aby ją nadać.')}</p>}
          </SettingsGroup>
          <p className="settings-footnote">{t('Preferencje zapisują się na koncie i działają na każdym urządzeniu.')}</p>
        </>}
        {section === 'appearance' && <>
          <SettingsGroup id="theme" title={t('Motyw')}>
            <div className="settings-row"><div className="settings-row-text"><h4 id="settings-theme-label">{t('Motyw interfejsu')}</h4><p>{t('Ciemny jest domyślny. Wybór zapisuje się na tym urządzeniu.')}</p></div>
              <div className="settings-control"><div className="settings-segmented" role="radiogroup" aria-labelledby="settings-theme-label">
                {([['dark', t('Ciemny')], ['light', t('Jasny')]] as const).map(([value, label]) => <label key={value}>
                  <input type="radio" name="settings-theme" value={value} checked={theme === value} onChange={() => setPreference(value)} /><span>{label}</span>
                </label>)}
              </div></div></div>
          </SettingsGroup>
          <SettingsGroup id="language" title={t('Język')}>
            <SettingRow title={t('Język interfejsu')} description={t('Teraz: polski. Treść pokoi i pytań jest po polsku. Wybór zapisuje się na tym urządzeniu.')}><LanguageLink className="settings-button" /></SettingRow>
          </SettingsGroup>
          <SettingsGroup id="motion" title={t('Dostępność')}>
            <SettingRow title={t('Ogranicz animacje')} description={t('Zatrzymuje ruch w całej aplikacji.')}
              extra={<div className="settings-motion">
                <ul className="settings-motion-list">
                  <li><PersonSimpleRun size={18} aria-hidden="true" />{t('Awatary i maskotki stoją w miejscu')}</li>
                  <li><Sword size={18} aria-hidden="true" />{t('Pojedynki w Arenie bez animacji ciosów')}</li>
                  <li><ArrowsDownUp size={18} aria-hidden="true" />{t('Przejścia i przewijanie bez płynnego ruchu')}</li>
                </ul>
                <figure className="settings-motion-demo" aria-hidden="true"><ArenaRunner avatar={account?.avatar ?? user?.avatar} className="settings-motion-runner" />
                  <figcaption>{calmMotion ? t('Podgląd: stoi') : t('Podgląd: biegnie')}</figcaption></figure>
              </div>}><Switch label={t('Ogranicz animacje')} checked={reducedMotion} onChange={value => { setReducedMotion(value); toast.success(t('Preferencja została zapisana na tym urządzeniu.')); }} /></SettingRow>
          </SettingsGroup>
          <p className="settings-footnote">{t('Ustawienia systemowe ograniczające ruch są zawsze respektowane. Preferencja animacji zapisuje się na tym urządzeniu.')}</p>
        </>}
        {section === 'security' && <>
          <SettingsGroup id="password" title={t('Hasło i logowanie')}>
            <SettingRow title={t('Hasło i metody logowania')} description={t('Zmień hasło, zarządzaj adresami e-mail i połączonymi kontami.')}><button className="settings-button" onClick={() => openUserProfile()}>{t('Zarządzaj dostępem')}</button></SettingRow>
          </SettingsGroup>
          <SettingsGroup id="session" title={t('Bieżąca sesja')}>
            <SettingRow title={t('Wyloguj się z tego urządzenia')} description={t('Zakończ korzystanie z konta w tej przeglądarce.')}><button className="settings-button" onClick={() => { logout(); navigate('/login'); }}>{t('Wyloguj się')}</button></SettingRow>
          </SettingsGroup>
          <SettingsGroup id="danger" title={t('Strefa niebezpieczna')} danger>
            <SettingRow title={t('Usuń konto')} description={t('Konto znika od razu i na zawsze. Nastąpi wylogowanie, a adres e-mail i nazwa użytkownika będą wolne do ponownej rejestracji.')}>
              <DeleteAccountDialog username={account?.username ?? user?.username ?? ''} passwordEnabled={clerkLoaded ? clerkUser?.passwordEnabled : undefined}
                onDelete={deleteAccount} /></SettingRow>
          </SettingsGroup>
        </>}
      </section>
    </div>
  </div>;
}
