import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createRepository, type Repository } from '../data/repository';
import type { BackupFile } from '../data/backup';
import { todayISO } from '../domain/dates';
import { getLog } from '../domain/logs';
import { compressImage } from '../photos/compress';
import { uid } from '../lib/id';
import type { DayLog, Persisted, Profile, Settings } from '../model';
import { applyAppearance } from '../theme';

export type Route =
  | { name: 'today' }
  | { name: 'progress' }
  | { name: 'workouts' }
  | { name: 'you' }
  | { name: 'day'; attemptId: string; date: string };

export interface PhotoMeta {
  id: string;
  attemptId: string;
  date: string;
  createdAt: string;
}

function parseHash(hash: string): Route {
  const parts = hash.replace(/^#/, '').split('/').filter(Boolean);
  if (parts[0] === 'progress') return { name: 'progress' };
  if (parts[0] === 'workouts' || parts[0] === 'ideas') return { name: 'workouts' };
  if (parts[0] === 'you') return { name: 'you' };
  if (parts[0] === 'day' && parts[1] && parts[2] && /^\d{4}-\d{2}-\d{2}$/.test(parts[2])) {
    return { name: 'day', attemptId: parts[1], date: parts[2] };
  }
  return { name: 'today' };
}

function hashFor(route: Route): string {
  if (route.name === 'progress') return '#/progress';
  if (route.name === 'workouts') return '#/workouts';
  if (route.name === 'you') return '#/you';
  if (route.name === 'day') return `#/day/${route.attemptId}/${route.date}`;
  return '#/today';
}

interface StoreValue {
  ready: boolean;
  data: Persisted | null;
  today: string;
  route: Route;
  photos: PhotoMeta[];
  photoUrl: (id: string | null | undefined) => string | null;
  error: string | null;
  toast: string | null;
  restartPaused: boolean;
  clearError: () => void;
  clearToast: () => void;
  go: (route: Route) => void;
  saveProfile: (profile: Profile) => Promise<void>;
  completeOnboarding: (profile: Profile) => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
  updateLog: (attemptId: string, date: string, mutate: (log: DayLog) => DayLog) => Promise<void>;
  restart: () => Promise<void>;
  startAnother: () => Promise<void>;
  shuffle: (which: 'indoor' | 'outdoor' | 'both') => Promise<void>;
  addPhoto: (attemptId: string, date: string, file: File) => Promise<void>;
  deletePhoto: (id: string) => Promise<void>;
  photoFullUrl: (id: string) => Promise<string | null>;
  buildBackup: () => Promise<BackupFile>;
  importBackup: (raw: unknown) => Promise<void>;
  resetAll: () => Promise<void>;
  pauseRestart: () => void;
  resumeRestart: () => void;
  report: (message: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('Store missing');
  return value;
}

function failure(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong on this phone.';
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const repoRef = useRef<Repository | null>(null);
  const dataRef = useRef<Persisted | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const urlsRef = useRef<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Persisted | null>(null);
  const [today, setToday] = useState(todayISO);
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [photos, setPhotos] = useState<PhotoMeta[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [restartPaused, setRestartPaused] = useState(false);

  const applyData = (next: Persisted) => {
    dataRef.current = next;
    setData(next);
  };

  const refreshPhotos = async () => {
    const repo = repoRef.current;
    if (!repo) return;
    const records = await repo.listPhotos();
    const next: Record<string, string> = {};
    for (const record of records) next[record.id] = URL.createObjectURL(record.thumb);
    for (const url of Object.values(urlsRef.current)) URL.revokeObjectURL(url);
    urlsRef.current = next;
    setPhotoUrls(next);
    setPhotos(
      records
        .map((record) => ({
          id: record.id,
          attemptId: record.attemptId,
          date: record.date,
          createdAt: record.createdAt,
        }))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    );
  };

  const run = (task: (repo: Repository, latest: Persisted) => Promise<Persisted | void>) => {
    const job = queue.current.then(async () => {
      const repo = repoRef.current;
      const latest = dataRef.current;
      if (!repo || !latest) return;
      try {
        const result = await task(repo, latest);
        if (result) applyData(result);
      } catch (caught) {
        setError(failure(caught));
      }
    });
    queue.current = job.then(
      () => undefined,
      () => undefined,
    );
    return job;
  };

  useEffect(() => {
    const repo = createRepository();
    repoRef.current = repo;
    let cancel = false;
    repo
      .load()
      .then(async (loaded) => {
        if (cancel) return;
        applyData(loaded);
        setReady(true);
        await refreshPhotos();
      })
      .catch((caught: unknown) => {
        if (!cancel) {
          setError(failure(caught));
          setReady(true);
        }
      });
    return () => {
      cancel = true;
      for (const url of Object.values(urlsRef.current)) URL.revokeObjectURL(url);
    };
    // The repository is created once for this phone session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(todayISO()), 30000);
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!data) return;
    const theme = data.settings.theme;
    const accent = data.settings.accent;
    applyAppearance(theme, accent);
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyAppearance('system', accent);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [data?.settings.theme, data?.settings.accent]);

  const api = useMemo<StoreValue>(() => {
    const go = (next: Route) => {
      const hash = hashFor(next);
      if (window.location.hash !== hash) window.location.hash = hash;
      setRoute(next);
    };
    return {
      ready,
      data,
      today,
      route,
      photos,
      photoUrl: (id) => (id ? (photoUrls[id] ?? null) : null),
      error,
      toast,
      restartPaused,
      clearError: () => setError(null),
      clearToast: () => setToast(null),
      go,
      report: (message) => setError(message),
      pauseRestart: () => setRestartPaused(true),
      resumeRestart: () => setRestartPaused(false),
      saveProfile: (profile) => run(async (repo) => repo.saveProfile(profile)),
      completeOnboarding: (profile) =>
        run(async (repo) => {
          const saved = await repo.completeOnboarding({ ...profile, name: profile.name.trim() });
          setToast(`Day 1 is set, ${profile.name.trim().split(/\s+/)[0] || 'friend'}.`);
          go({ name: 'today' });
          return saved;
        }),
      saveSettings: (settings) => run(async (repo) => repo.saveSettings(settings)),
      updateLog: (attemptId, date, mutate) =>
        run(async (repo, latest) => repo.saveLog(mutate(getLog(latest, attemptId, date)))),
      restart: () =>
        run(async (repo) => {
          const saved = await repo.restart(todayISO());
          setRestartPaused(false);
          setToast('Day 1 starts today. Earlier days stay in Progress.');
          go({ name: 'today' });
          return saved;
        }),
      startAnother: () =>
        run(async (repo) => {
          const saved = await repo.startAnother(todayISO());
          setToast('A new Day 1 starts today.');
          go({ name: 'today' });
          return saved;
        }),
      shuffle: (which) => run(async (repo) => repo.shuffle(todayISO(), which)),
      addPhoto: async (attemptId, date, file) => {
        if (!file.type.startsWith('image/')) {
          setError('Choose a photo.');
          return;
        }
        const { blob, thumb } = await compressImage(file);
        const id = uid();
        await run(async (repo, latest) => {
          const base = getLog(latest, attemptId, date);
          const previous = base.photoId;
          await repo.putPhoto({
            id,
            attemptId,
            date,
            createdAt: new Date().toISOString(),
            blob,
            thumb,
          });
          const saved = await repo.saveLog({ ...base, photoId: id });
          if (previous) await repo.deletePhotoAndUnlink(previous);
          return previous ? repo.snapshot() : saved;
        });
        await refreshPhotos();
        setToast('Photo saved on this phone.');
      },
      deletePhoto: async (id) => {
        await run(async (repo) => repo.deletePhotoAndUnlink(id));
        await refreshPhotos();
        setToast('Photo removed from this phone.');
      },
      photoFullUrl: async (id) => {
        const record = await repoRef.current?.getPhoto(id);
        return record ? URL.createObjectURL(record.blob) : null;
      },
      buildBackup: async () => {
        const repo = repoRef.current;
        if (!repo) throw new Error('The log is still opening.');
        return repo.exportBackup();
      },
      importBackup: async (raw) => {
        await run(async (repo) => repo.importBackup(raw));
        await refreshPhotos();
        setToast('Backup restored on this phone.');
        go({ name: 'today' });
      },
      resetAll: async () => {
        await run(async (repo) => repo.resetAll());
        await refreshPhotos();
        setRestartPaused(false);
        setToast('The log on this phone is cleared.');
        go({ name: 'today' });
      },
    };
    // The queue closes over refs. State listed here refreshes the public snapshot.
  }, [ready, data, today, route, photos, photoUrls, error, toast, restartPaused]);

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}
