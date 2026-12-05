import { blobToDataUrl, dataUrlToBlob, parseBackup, type BackupFile } from './backup';
import { freshData } from './defaults';
import { browserStores, type DataStore, type PhotoRecord, type PhotoStore } from './storage';
import { LocalOnlySyncAdapter, makeChange, type SyncAdapter } from './sync';
import { addDays } from '../domain/dates';
import { isAttemptComplete, logsForAttempt } from '../domain/progress';
import { uid } from '../lib/id';
import { CHALLENGE_DAYS, type DayLog, type Persisted, type Profile, type Settings } from '../model';

export interface RepositoryDeps {
  data: DataStore;
  photos: PhotoStore;
  sync: SyncAdapter;
}

export class Repository {
  private cache: Persisted = freshData();

  constructor(private readonly deps: RepositoryDeps) {}

  async load(): Promise<Persisted> {
    const existing = await this.deps.data.read();
    this.cache = existing ?? freshData();
    const current = this.cache.attempts.at(-1);
    if (
      current &&
      current.reason === 'active' &&
      isAttemptComplete(current, logsForAttempt(this.cache.logs, current.id))
    ) {
      current.reason = 'completed';
      current.endDate = addDays(current.startDate, CHALLENGE_DAYS - 1);
      await this.deps.data.write(this.cache);
    } else if (!existing) {
      await this.deps.data.write(this.cache);
    }
    return structuredClone(this.cache);
  }

  snapshot(): Persisted {
    return structuredClone(this.cache);
  }

  private async commit(next: Persisted, keys: { entity: Parameters<typeof makeChange>[0]; op: 'upsert' | 'delete'; key: string }[]): Promise<Persisted> {
    await this.deps.data.write(next);
    this.cache = next;
    for (const change of keys) {
      await this.deps.sync.enqueue(makeChange(change.entity, change.op, change.key));
    }
    return structuredClone(this.cache);
  }

  async saveProfile(profile: Profile): Promise<Persisted> {
    const next = structuredClone(this.cache);
    next.profile = { ...profile, updatedAt: new Date().toISOString() };
    const current = next.attempts.at(-1);
    if (current?.reason === 'active') current.startDate = profile.startDate;
    return this.commit(next, [{ entity: 'profile', op: 'upsert', key: profile.id }]);
  }

  async completeOnboarding(profile: Profile): Promise<Persisted> {
    const next = structuredClone(this.cache);
    const now = new Date().toISOString();
    next.profile = { ...profile, updatedAt: now };
    next.settings = {
      ...next.settings,
      onboardingComplete: true,
      reminders: next.settings.reminders.map((reminder) =>
        reminder.id === 'workout' ? { ...reminder, time: profile.preferredWorkoutTime || reminder.time } : reminder,
      ),
    };
    const attemptId = uid();
    next.attempts = [
      {
        id: attemptId,
        number: 1,
        startDate: profile.startDate,
        endDate: null,
        reason: 'active',
      },
    ];
    next.logs = [];
    next.salt = { date: profile.startDate, indoor: 0, outdoor: 0 };
    return this.commit(next, [
      { entity: 'profile', op: 'upsert', key: profile.id },
      { entity: 'attempt', op: 'upsert', key: attemptId },
      { entity: 'settings', op: 'upsert', key: 'settings' },
    ]);
  }

  async saveSettings(settings: Settings): Promise<Persisted> {
    const next = structuredClone(this.cache);
    next.settings = settings;
    return this.commit(next, [{ entity: 'settings', op: 'upsert', key: 'settings' }]);
  }

  async saveLog(log: DayLog): Promise<Persisted> {
    const next = structuredClone(this.cache);
    const saved: DayLog = { ...log, updatedAt: new Date().toISOString() };
    const index = next.logs.findIndex((item) => item.attemptId === saved.attemptId && item.date === saved.date);
    if (index >= 0) next.logs[index] = saved;
    else next.logs.push(saved);
    const current = next.attempts.at(-1);
    if (current && current.id === saved.attemptId && current.reason === 'active') {
      if (isAttemptComplete(current, logsForAttempt(next.logs, current.id))) {
        current.reason = 'completed';
        current.endDate = addDays(current.startDate, CHALLENGE_DAYS - 1);
      }
    }
    return this.commit(next, [{ entity: 'log', op: 'upsert', key: `${saved.attemptId}:${saved.date}` }]);
  }

  async restart(today: string): Promise<Persisted> {
    const next = structuredClone(this.cache);
    const current = next.attempts.at(-1);
    if (!current || !next.profile) return structuredClone(next);
    const freshId = uid();
    for (const log of next.logs) {
      if (log.attemptId === current.id && log.date === today) log.attemptId = freshId;
    }
    const yesterday = addDays(today, -1);
    current.endDate = yesterday < current.startDate ? current.startDate : yesterday;
    current.reason = 'restart';
    next.attempts.push({
      id: freshId,
      number: current.number + 1,
      startDate: today,
      endDate: null,
      reason: 'active',
    });
    next.profile = { ...next.profile, startDate: today, updatedAt: new Date().toISOString() };
    next.salt = { date: today, indoor: 0, outdoor: 0 };
    return this.commit(next, [
      { entity: 'attempt', op: 'upsert', key: current.id },
      { entity: 'attempt', op: 'upsert', key: freshId },
      { entity: 'profile', op: 'upsert', key: next.profile.id },
    ]);
  }

  async startAnother(today: string): Promise<Persisted> {
    const next = structuredClone(this.cache);
    const current = next.attempts.at(-1);
    if (!current || !next.profile) return structuredClone(next);
    if (!current.endDate) current.endDate = today;
    current.reason = 'completed';
    const freshId = uid();
    next.attempts.push({
      id: freshId,
      number: current.number + 1,
      startDate: today,
      endDate: null,
      reason: 'active',
    });
    next.profile = { ...next.profile, startDate: today, updatedAt: new Date().toISOString() };
    next.salt = { date: today, indoor: 0, outdoor: 0 };
    return this.commit(next, [
      { entity: 'attempt', op: 'upsert', key: current.id },
      { entity: 'attempt', op: 'upsert', key: freshId },
      { entity: 'profile', op: 'upsert', key: next.profile.id },
    ]);
  }

  async shuffle(today: string, which: 'indoor' | 'outdoor' | 'both'): Promise<Persisted> {
    const next = structuredClone(this.cache);
    const salt = next.salt.date === today ? next.salt : { date: today, indoor: 0, outdoor: 0 };
    if (which === 'indoor' || which === 'both') salt.indoor += 1;
    if (which === 'outdoor' || which === 'both') salt.outdoor += 1;
    next.salt = salt;
    return this.commit(next, [{ entity: 'salt', op: 'upsert', key: today }]);
  }

  async putPhoto(photo: PhotoRecord): Promise<void> {
    await this.deps.photos.put(photo);
    await this.deps.sync.enqueue(makeChange('photo', 'upsert', photo.id));
  }

  async getPhoto(id: string): Promise<PhotoRecord | null> {
    return this.deps.photos.get(id);
  }

  async listPhotos(): Promise<PhotoRecord[]> {
    return this.deps.photos.list();
  }

  async deletePhotoAndUnlink(id: string): Promise<Persisted> {
    await this.deps.photos.delete(id);
    const next = structuredClone(this.cache);
    for (const log of next.logs) {
      if (log.photoId === id) log.photoId = null;
    }
    return this.commit(next, [{ entity: 'photo', op: 'delete', key: id }]);
  }

  async exportBackup(): Promise<BackupFile> {
    const photos = await this.deps.photos.list();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      app: '75-hard',
      data: structuredClone(this.cache),
      photos: await Promise.all(
        photos.map(async (photo) => ({
          id: photo.id,
          attemptId: photo.attemptId,
          date: photo.date,
          createdAt: photo.createdAt,
          dataUrl: await blobToDataUrl(photo.blob),
          thumbDataUrl: await blobToDataUrl(photo.thumb),
        })),
      ),
    };
  }

  async importBackup(raw: unknown): Promise<Persisted> {
    const backup = parseBackup(raw);
    const photos = backup.photos.map((photo) => ({
      id: photo.id,
      attemptId: photo.attemptId,
      date: photo.date,
      createdAt: photo.createdAt,
      blob: dataUrlToBlob(photo.dataUrl),
      thumb: dataUrlToBlob(photo.thumbDataUrl || photo.dataUrl),
    }));
    await this.deps.photos.clear();
    for (const photo of photos) await this.deps.photos.put(photo);
    return this.commit(backup.data, [{ entity: 'profile', op: 'upsert', key: backup.data.profile?.id ?? 'import' }]);
  }

  async resetAll(): Promise<Persisted> {
    await this.deps.photos.clear();
    return this.commit(freshData(), [{ entity: 'reset', op: 'delete', key: 'all' }]);
  }
}

export function createRepository(deps?: Partial<RepositoryDeps>): Repository {
  const browser = browserStores();
  return new Repository({
    data: deps?.data ?? browser.data,
    photos: deps?.photos ?? browser.photos,
    sync: deps?.sync ?? new LocalOnlySyncAdapter(),
  });
}
