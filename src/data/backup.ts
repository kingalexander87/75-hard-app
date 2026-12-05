import { defaultSettings, freshData } from './defaults';
import type {
  Attempt,
  CustomItem,
  DayLog,
  Equipment,
  Persisted,
  Profile,
  Settings,
  WorkoutEntry,
} from '../model';

export interface BackupPhoto {
  id: string;
  attemptId: string;
  date: string;
  createdAt: string;
  dataUrl: string;
  thumbDataUrl?: string;
}

export interface BackupFile {
  version: 1;
  exportedAt: string;
  app: '75-hard';
  data: Persisted;
  photos: BackupPhoto[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function workout(value: unknown, location: 'indoor' | 'outdoor'): WorkoutEntry {
  const record = isRecord(value) ? value : {};
  const loc = record.location === 'outdoor' || record.location === 'indoor' ? record.location : location;
  return {
    done: bool(record.done),
    type: str(record.type),
    durationMin: num(record.durationMin),
    location: loc,
    note: str(record.note),
  };
}

function equipment(value: unknown): Equipment {
  const record = isRecord(value) ? value : {};
  const presets = Array.isArray(record.presets) ? record.presets.filter((item) => typeof item === 'string') : ['outdoors'];
  const weights = Array.isArray(record.dumbbellWeights)
    ? record.dumbbellWeights.filter((item) => typeof item === 'number' && item > 0)
    : [];
  const custom = Array.isArray(record.custom) ? record.custom.filter((item) => typeof item === 'string') : [];
  return {
    presets: presets as Equipment['presets'],
    dumbbellWeights: weights as number[],
    weightUnit: record.weightUnit === 'kg' ? 'kg' : 'lb',
    custom: custom as string[],
  };
}

function customItems(value: unknown): CustomItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.label !== 'string') return [];
    const kind = item.kind === 'steps' || item.kind === 'sleep' || item.kind === 'vitamins' || item.kind === 'custom'
      ? item.kind
      : 'custom';
    return [{ id: item.id, label: item.label, kind, target: str(item.target) }];
  });
}

function profile(value: unknown): Profile | null {
  if (!isRecord(value) || typeof value.name !== 'string' || typeof value.id !== 'string') return null;
  const prefs = (input: unknown) =>
    Array.isArray(input) ? (input.filter((item) => typeof item === 'string') as Profile['likedWorkouts']) : [];
  const level = value.fitnessLevel;
  return {
    id: value.id,
    name: value.name,
    startDate: str(value.startDate, '1970-01-01'),
    dietDescription: str(value.dietDescription),
    foodsToAvoid: str(value.foodsToAvoid),
    equipment: equipment(value.equipment),
    fitnessLevel: level === 'intermediate' || level === 'advanced' || level === 'beginner' ? level : 'beginner',
    injuries: str(value.injuries),
    mainGoal: str(value.mainGoal),
    likedWorkouts: prefs(value.likedWorkouts),
    dislikedWorkouts: prefs(value.dislikedWorkouts),
    preferredWorkoutTime: str(value.preferredWorkoutTime, '07:00'),
    customItems: customItems(value.customItems),
    createdAt: str(value.createdAt, new Date().toISOString()),
    updatedAt: str(value.updatedAt, new Date().toISOString()),
  };
}

function attempts(value: unknown): Attempt[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.startDate !== 'string') return [];
    const reason = item.reason === 'restart' || item.reason === 'completed' || item.reason === 'active' ? item.reason : 'active';
    return [
      {
        id: item.id,
        number: num(item.number, 1),
        startDate: item.startDate,
        endDate: typeof item.endDate === 'string' ? item.endDate : null,
        reason,
      },
    ];
  });
}

function logs(value: unknown): DayLog[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.date !== 'string' || typeof item.attemptId !== 'string') return [];
    const custom: DayLog['custom'] = {};
    if (isRecord(item.custom)) {
      for (const [key, entry] of Object.entries(item.custom)) {
        const record = isRecord(entry) ? entry : {};
        custom[key] = { done: bool(record.done), note: str(record.note) };
      }
    }
    const meals = Array.isArray(item.meals)
      ? item.meals.flatMap((meal) => {
          if (!isRecord(meal) || typeof meal.id !== 'string') return [];
          return [{ id: meal.id, name: str(meal.name) }];
        })
      : [];
    const pours = Array.isArray(item.pours)
      ? item.pours.flatMap((pour) => {
          if (!isRecord(pour) || typeof pour.id !== 'string') return [];
          return [{ id: pour.id, oz: num(pour.oz), at: str(pour.at) }];
        })
      : [];
    return [
      {
        date: item.date,
        attemptId: item.attemptId,
        workout1: workout(item.workout1, 'indoor'),
        workout2: workout(item.workout2, 'outdoor'),
        dietFollowed: bool(item.dietFollowed),
        meals,
        dietNote: str(item.dietNote),
        noAlcohol: bool(item.noAlcohol),
        alcoholNote: str(item.alcoholNote),
        waterOz: num(item.waterOz),
        pours,
        waterNote: str(item.waterNote),
        bookTitle: str(item.bookTitle),
        pagesRead: num(item.pagesRead),
        readingNote: str(item.readingNote),
        photoId: typeof item.photoId === 'string' ? item.photoId : null,
        photoNote: str(item.photoNote),
        custom,
        updatedAt: str(item.updatedAt, new Date().toISOString()),
      },
    ];
  });
}

function settings(value: unknown): Settings {
  const base = defaultSettings();
  if (!isRecord(value)) return base;
  const theme = value.theme === 'light' || value.theme === 'dark' || value.theme === 'system' ? value.theme : base.theme;
  const accent =
    value.accent === 'orange' ||
    value.accent === 'blue' ||
    value.accent === 'purple' ||
    value.accent === 'red' ||
    value.accent === 'ocean'
      ? value.accent
      : base.accent;
  const reminders = Array.isArray(value.reminders)
    ? value.reminders.flatMap((item) => {
        if (!isRecord(item) || typeof item.id !== 'string') return [];
        return [
          {
            id: item.id,
            label: str(item.label, 'Reminder'),
            time: str(item.time, '09:00'),
            enabled: bool(item.enabled, true),
            body: str(item.body, '75 Hard check-in.'),
          },
        ];
      })
    : base.reminders;
  return {
    theme,
    accent,
    remindersEnabled: bool(value.remindersEnabled),
    reminders: reminders.length ? reminders : base.reminders,
    onboardingComplete: bool(value.onboardingComplete),
  };
}

export function normalizePersisted(value: unknown): Persisted | null {
  if (!isRecord(value) || value.version !== 1) return null;
  const salt = isRecord(value.salt) ? value.salt : {};
  return {
    version: 1,
    profile: profile(value.profile),
    settings: settings(value.settings),
    attempts: attempts(value.attempts),
    logs: logs(value.logs),
    salt: {
      date: str(salt.date, freshData().salt.date),
      indoor: num(salt.indoor),
      outdoor: num(salt.outdoor),
    },
  };
}

export function parseBackup(value: unknown): BackupFile {
  if (!isRecord(value)) throw new Error('That file is not a 75 Hard backup.');
  if (value.app !== '75-hard') throw new Error('That file is not a 75 Hard backup.');
  if (value.version !== 1) throw new Error('This backup version is not supported.');
  const data = normalizePersisted(value.data);
  if (!data) throw new Error('The backup is missing its data.');
  if (!Array.isArray(value.photos)) throw new Error('The backup is missing its photos.');
  const photos: BackupPhoto[] = value.photos.flatMap((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.dataUrl !== 'string') return [];
    return [
      {
        id: item.id,
        attemptId: str(item.attemptId),
        date: str(item.date),
        createdAt: str(item.createdAt, new Date().toISOString()),
        dataUrl: item.dataUrl,
        thumbDataUrl: typeof item.thumbDataUrl === 'string' ? item.thumbDataUrl : undefined,
      },
    ];
  });
  return {
    version: 1,
    exportedAt: str(value.exportedAt, new Date().toISOString()),
    app: '75-hard',
    data,
    photos,
  };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read a photo.'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, encoded] = dataUrl.split(',');
  if (!header || !encoded) throw new Error('A photo in the backup could not be read.');
  const mime = /data:(.*?);base64/.exec(header)?.[1] || 'image/jpeg';
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
