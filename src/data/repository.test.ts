import { describe, expect, it } from 'vitest';
import { draftProfile } from './defaults';
import { MemoryDataStore, MemoryPhotoStore } from './storage';
import { Repository } from './repository';
import { LocalOnlySyncAdapter, type SyncAdapter, type SyncChange } from './sync';
import { parseBackup } from './backup';
import { emptyLog } from '../domain/logs';
import { sampleProfile, completeLog } from '../test/helpers';

class RecordingSync implements SyncAdapter {
  changes: SyncChange[] = [];

  status() {
    return { mode: 'local-only' as const, pending: this.changes.length, lastAttempt: null };
  }

  async enqueue(change: SyncChange) {
    this.changes.push(change);
  }

  async flush() {
    return { pushed: 0 };
  }

  async pull() {
    return [];
  }
}

function repo(sync: SyncAdapter = new RecordingSync()) {
  return new Repository({
    data: new MemoryDataStore(),
    photos: new MemoryPhotoStore(),
    sync,
  });
}

describe('repository', () => {
  it('reloads a profile from the same store and records a sync stub change', async () => {
    const sync = new RecordingSync();
    const data = new MemoryDataStore();
    const photos = new MemoryPhotoStore();
    const first = new Repository({ data, photos, sync });
    await first.load();
    await first.completeOnboarding(sampleProfile());
    expect(sync.changes.some((change) => change.entity === 'profile')).toBe(true);
    const second = new Repository({ data, photos, sync: new LocalOnlySyncAdapter() });
    const loaded = await second.load();
    expect(loaded.profile?.name).toBe('Sam');
    expect(loaded.settings.onboardingComplete).toBe(true);
    expect(loaded.attempts).toHaveLength(1);
    expect(await second.listPhotos()).toEqual([]);
  });

  it('restarts at day 1, keeps history, and moves today’s partial log forward', async () => {
    const store = repo();
    await store.load();
    await store.completeOnboarding(sampleProfile({ startDate: '2026-03-01' }));
    const attemptId = store.snapshot().attempts[0]?.id ?? '';
    await store.saveLog(completeLog('2026-03-01', attemptId));
    await store.saveLog({ ...emptyLog('2026-03-03', attemptId, []), waterOz: 16 });
    const next = await store.restart('2026-03-03');
    expect(next.attempts.map((attempt) => attempt.reason)).toEqual(['restart', 'active']);
    expect(next.attempts[1]?.startDate).toBe('2026-03-03');
    expect(next.logs.find((log) => log.date === '2026-03-01')?.attemptId).toBe(attemptId);
    expect(next.logs.find((log) => log.date === '2026-03-03')?.attemptId).toBe(next.attempts[1]?.id);
    expect(next.profile?.startDate).toBe('2026-03-03');
    expect(next.logs).toHaveLength(2);
  });

  it('round-trips a backup with a photo', async () => {
    const store = repo();
    await store.load();
    await store.completeOnboarding(sampleProfile());
    const attemptId = store.snapshot().attempts[0]?.id ?? '';
    const bytes = new Uint8Array([1, 2, 3, 4]);
    await store.putPhoto({
      id: 'pic',
      attemptId,
      date: '2026-03-01',
      createdAt: '2026-03-01T12:00:00.000Z',
      blob: new Blob([bytes], { type: 'image/png' }),
      thumb: new Blob([bytes], { type: 'image/png' }),
    });
    await store.saveLog(completeLog('2026-03-01', attemptId, { photoId: 'pic' }));
    const backup = await store.exportBackup();
    const other = repo();
    await other.load();
    await other.importBackup(backup);
    expect(other.snapshot().profile?.name).toBe('Sam');
    expect(other.snapshot().logs).toHaveLength(1);
    const photos = await other.listPhotos();
    expect(photos).toHaveLength(1);
    expect(photos[0]?.id).toBe('pic');
  });

  it('rejects a file that is not a backup and can erase the phone', async () => {
    expect(() => parseBackup({ hello: true })).toThrow(/not a 75 Hard backup/);
    const store = repo();
    await store.load();
    await store.completeOnboarding(draftProfile('2026-03-01'));
    const cleared = await store.resetAll();
    expect(cleared.profile).toBeNull();
    expect(cleared.settings.onboardingComplete).toBe(false);
  });
});
