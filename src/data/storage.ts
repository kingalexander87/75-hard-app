import { normalizePersisted } from './backup';
import type { Persisted } from '../model';

export const DATA_KEY = '75h.v1';
export const PHOTO_DB = '75-hard';
const PHOTO_STORE = 'photos';

export interface DataStore {
  read(): Promise<Persisted | null>;
  write(data: Persisted): Promise<void>;
  clear(): Promise<void>;
}

export interface PhotoRecord {
  id: string;
  attemptId: string;
  date: string;
  createdAt: string;
  blob: Blob;
  thumb: Blob;
}

export interface PhotoStore {
  put(photo: PhotoRecord): Promise<void>;
  get(id: string): Promise<PhotoRecord | null>;
  delete(id: string): Promise<void>;
  list(): Promise<PhotoRecord[]>;
  clear(): Promise<void>;
}

export class MemoryDataStore implements DataStore {
  private value: Persisted | null = null;

  async read(): Promise<Persisted | null> {
    return this.value ? structuredClone(this.value) : null;
  }

  async write(data: Persisted): Promise<void> {
    this.value = structuredClone(data);
  }

  async clear(): Promise<void> {
    this.value = null;
  }
}

export class LocalDataStore implements DataStore {
  async read(): Promise<Persisted | null> {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return null;
    try {
      const parsed = normalizePersisted(JSON.parse(raw));
      if (!parsed && !localStorage.getItem('75h.corrupt')) localStorage.setItem('75h.corrupt', raw);
      return parsed;
    } catch {
      if (!localStorage.getItem('75h.corrupt')) localStorage.setItem('75h.corrupt', raw);
      return null;
    }
  }

  async write(data: Persisted): Promise<void> {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    } catch {
      throw new Error('This phone is out of space for the log. Export a backup, then remove a few photos.');
    }
  }

  async clear(): Promise<void> {
    localStorage.removeItem(DATA_KEY);
  }
}

export class MemoryPhotoStore implements PhotoStore {
  private photos = new Map<string, PhotoRecord>();

  async put(photo: PhotoRecord): Promise<void> {
    this.photos.set(photo.id, photo);
  }

  async get(id: string): Promise<PhotoRecord | null> {
    return this.photos.get(id) ?? null;
  }

  async delete(id: string): Promise<void> {
    this.photos.delete(id);
  }

  async list(): Promise<PhotoRecord[]> {
    return [...this.photos.values()];
  }

  async clear(): Promise<void> {
    this.photos.clear();
  }
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Photo storage failed.'));
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(PHOTO_DB, 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error ?? new Error('Could not open photo storage.'));
  });
}

export class IdbPhotoStore implements PhotoStore {
  private db: Promise<IDBDatabase> | null = null;

  private database(): Promise<IDBDatabase> {
    if (!this.db) this.db = openDb();
    return this.db;
  }

  private async tx(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    const db = await this.database();
    return db.transaction(PHOTO_STORE, mode).objectStore(PHOTO_STORE);
  }

  async put(photo: PhotoRecord): Promise<void> {
    await request((await this.tx('readwrite')).put(photo));
  }

  async get(id: string): Promise<PhotoRecord | null> {
    const result = await request<PhotoRecord | undefined>((await this.tx('readonly')).get(id));
    return result ?? null;
  }

  async delete(id: string): Promise<void> {
    await request((await this.tx('readwrite')).delete(id));
  }

  async list(): Promise<PhotoRecord[]> {
    const result = await request<PhotoRecord[]>((await this.tx('readonly')).getAll());
    return result ?? [];
  }

  async clear(): Promise<void> {
    await request((await this.tx('readwrite')).clear());
  }
}

export function browserStores(): { data: DataStore; photos: PhotoStore } {
  return { data: new LocalDataStore(), photos: new IdbPhotoStore() };
}
