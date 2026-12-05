import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addDays, firstName, missedLabel } from '../domain/dates';
import { getLog } from '../domain/logs';
import { currentAttempt, displayDay, logsForAttempt, missedDates } from '../domain/progress';
import { IconProgress, IconToday, IconWorkouts, IconYou, Modal } from '../components/ui';
import { useReminders } from '../notifications/useReminders';
import type { Settings } from '../model';
import { useStore, type Route } from '../state/store';
import { ProgressScreen } from './ProgressScreen';
import { Today } from './Today';
import { Workouts } from './Workouts';
import { You } from './You';

const EMPTY_SETTINGS: Settings = {
  theme: 'system',
  accent: 'orange',
  remindersEnabled: false,
  reminders: [],
  onboardingComplete: false,
};

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function Shell() {
  const store = useStore();
  const data = store.data;
  const mainRef = useRef<HTMLElement>(null);
  const online = useOnline();
  const profile = data?.profile ?? null;
  const attempt = data ? currentAttempt(data.attempts) : null;
  const logs = data && attempt ? logsForAttempt(data.logs, attempt.id) : [];
  const missed = attempt && attempt.reason === 'active' ? missedDates(attempt.startDate, store.today, logs) : [];
  const todayLog = data && attempt ? getLog(data, attempt.id, store.today) : null;
  const reminders = useReminders(data?.settings ?? EMPTY_SETTINGS, todayLog, store.today);
  const routeKey = store.route.name === 'day' ? `${store.route.attemptId}/${store.route.date}` : store.route.name;

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [routeKey]);

  if (!data || !profile || !attempt) return null;
  const day = displayDay(attempt.startDate, store.today);
  const tab = store.route.name === 'day' ? 'today' : store.route.name;
  const yesterday = addDays(store.today, -1);
  const canLogYesterday = missed.length === 1 && missed[0] === yesterday;

  return (
    <div className="app-frame">
      {store.error ? (
        <div className="error-banner" role="alert">
          <p>{store.error}</p>
          <button type="button" onClick={store.clearError}>
            Dismiss
          </button>
        </div>
      ) : null}
      {!online ? <p className="offline">Offline. Your log is still on this phone.</p> : null}
      <header className="header">
        <div className="logo">
          <span className="logo-mark">75</span> Hard
        </div>
        <button type="button" className="day-pill" onClick={() => store.go({ name: 'progress' })}>
          Day {day}
        </button>
      </header>
      {reminders.banner ? (
        <div className="banner">
          <p>
            <strong>{reminders.banner.label}.</strong> {reminders.banner.body}
          </p>
          <button type="button" onClick={reminders.dismiss}>
            Got it
          </button>
        </div>
      ) : null}
      {missed.length > 0 && store.restartPaused ? (
        <div className="banner warn">
          <p>A day was missed. The rules say start over at Day 1.</p>
          <button type="button" onClick={store.resumeRestart}>
            Review
          </button>
        </div>
      ) : null}
      <main className="main" ref={mainRef}>
        {store.route.name === 'progress' ? <ProgressScreen /> : null}
        {store.route.name === 'workouts' ? <Workouts /> : null}
        {store.route.name === 'you' ? <You /> : null}
        {store.route.name === 'today' ? <Today attemptId={attempt.id} date={store.today} /> : null}
        {store.route.name === 'day' ? <Today attemptId={store.route.attemptId} date={store.route.date} /> : null}
      </main>
      <nav className="nav" aria-label="Primary">
        <NavButton name="today" tab={tab} label="Today" icon={<IconToday />} />
        <NavButton name="workouts" tab={tab} label="Workouts" icon={<IconWorkouts />} />
        <NavButton name="progress" tab={tab} label="Progress" icon={<IconProgress />} />
        <NavButton name="you" tab={tab} label="You" icon={<IconYou />} />
      </nav>
      {missed.length > 0 && !store.restartPaused ? (
        <Modal title="Start over at Day 1?">
          <p>
            {missedLabel(missed)} {missed.length === 1 ? 'wasn’t' : 'weren’t'} finished. 75 Hard starts again at Day 1 when a
            day is missed. Everything you’ve already logged stays in your history.
          </p>
          <div className="stack">
            <button type="button" className="btn btn-primary" onClick={() => void store.restart()}>
              Restart at Day 1
            </button>
            {canLogYesterday ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  store.pauseRestart();
                  store.go({ name: 'day', attemptId: attempt.id, date: yesterday });
                }}
              >
                Log yesterday
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                store.pauseRestart();
                store.go({ name: 'progress' });
              }}
            >
              I’ll decide later
            </button>
          </div>
          <p className="hint">This is {firstName(profile.name)}’s log on this phone.</p>
        </Modal>
      ) : null}
    </div>
  );
}

function NavButton({
  name,
  tab,
  label,
  icon,
}: {
  name: Exclude<Route['name'], 'day'>;
  tab: string;
  label: string;
  icon: ReactNode;
}) {
  const store = useStore();
  return (
    <button type="button" aria-current={tab === name ? 'page' : undefined} onClick={() => store.go({ name })}>
      {icon}
      {label}
    </button>
  );
}
