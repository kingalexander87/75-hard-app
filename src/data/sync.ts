import { uid } from '../lib/id';

export type SyncEntity = 'profile' | 'settings' | 'attempt' | 'log' | 'photo' | 'salt' | 'reset';

export interface SyncChange {
  id: string;
  entity: SyncEntity;
  op: 'upsert' | 'delete';
  key: string;
  at: string;
}

export interface SyncStatus {
  mode: 'local-only';
  pending: number;
  lastAttempt: string | null;
}

/**
 * Opt-in sync can be added later so two people can see each other's check-ins.
 * A real adapter would persist this queue and upload photo blobs by id.
 * The local adapter acknowledges writes and keeps them on the phone.
 */
export interface SyncAdapter {
  status(): SyncStatus;
  enqueue(change: SyncChange): Promise<void>;
  flush(): Promise<{ pushed: number }>;
  pull(): Promise<SyncChange[]>;
}

export class LocalOnlySyncAdapter implements SyncAdapter {
  status(): SyncStatus {
    return { mode: 'local-only', pending: 0, lastAttempt: null };
  }

  async enqueue(): Promise<void> {
    // Nothing leaves this phone.
  }

  async flush(): Promise<{ pushed: number }> {
    return { pushed: 0 };
  }

  async pull(): Promise<SyncChange[]> {
    return [];
  }
}

export function makeChange(entity: SyncEntity, op: SyncChange['op'], key: string): SyncChange {
  return { id: uid(), entity, op, key, at: new Date().toISOString() };
}
