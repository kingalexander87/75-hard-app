import { suggestionSummary, type WorkoutSuggestion } from './suggest';
import { uid } from '../lib/id';
import {
  READING_PAGES,
  WORKOUT_MIN,
  type CustomItem,
  type DayLog,
  type Persisted,
  type WorkoutEntry,
  type WorkoutLocation,
} from '../model';

export interface LoggedWorkout {
  date: string;
  attemptId: string;
  slot: 'workout1' | 'workout2';
  entry: WorkoutEntry;
}

export function loggedWorkouts(logs: DayLog[]): LoggedWorkout[] {
  const rows: LoggedWorkout[] = [];
  for (const log of logs) {
    for (const slot of ['workout1', 'workout2'] as const) {
      const entry = log[slot];
      if (entry.done || entry.type.trim() || entry.durationMin > 0) {
        rows.push({ date: log.date, attemptId: log.attemptId, slot, entry });
      }
    }
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slot === 'workout1' ? -1 : 1));
  return rows;
}

export function emptyWorkout(location: WorkoutLocation): WorkoutEntry {
  return { done: false, type: '', durationMin: 0, location, note: '' };
}

export function emptyLog(date: string, attemptId: string, customItems: CustomItem[]): DayLog {
  const custom: DayLog['custom'] = {};
  for (const item of customItems) custom[item.id] = { done: false, note: '' };
  return {
    date,
    attemptId,
    workout1: emptyWorkout('indoor'),
    workout2: emptyWorkout('outdoor'),
    dietFollowed: false,
    meals: [],
    dietNote: '',
    noAlcohol: false,
    alcoholNote: '',
    waterOz: 0,
    pours: [],
    waterNote: '',
    bookTitle: '',
    pagesRead: 0,
    readingNote: '',
    photoId: null,
    photoNote: '',
    custom,
    updatedAt: new Date().toISOString(),
  };
}

export function ensureCustom(log: DayLog, customItems: CustomItem[]): DayLog {
  const custom = { ...log.custom };
  for (const item of customItems) {
    if (!custom[item.id]) custom[item.id] = { done: false, note: '' };
  }
  return { ...log, custom };
}

export function getLog(data: Persisted, attemptId: string, date: string): DayLog {
  const customItems = data.profile?.customItems ?? [];
  const existing = data.logs.find((log) => log.attemptId === attemptId && log.date === date);
  if (existing) return ensureCustom(structuredClone(existing), customItems);
  const fresh = emptyLog(date, attemptId, customItems);
  const previous = [...data.logs].reverse().find((log) => log.bookTitle.trim());
  if (previous) fresh.bookTitle = previous.bookTitle;
  return fresh;
}

export function addPour(log: DayLog, ounces: number): DayLog {
  const oz = Math.max(1, Math.min(200, Math.round(ounces)));
  return {
    ...log,
    waterOz: log.waterOz + oz,
    pours: [...log.pours, { id: uid(), oz, at: new Date().toISOString() }],
  };
}

export function undoPour(log: DayLog): DayLog {
  if (!log.pours.length) return { ...log, waterOz: 0, pours: [] };
  const pours = log.pours.slice(0, -1);
  return { ...log, pours, waterOz: pours.reduce((sum, pour) => sum + pour.oz, 0) };
}

export function setWaterOz(log: DayLog, ounces: number): DayLog {
  const oz = Math.max(0, Math.min(2000, Math.round(ounces)));
  return {
    ...log,
    waterOz: oz,
    pours: oz > 0 ? [{ id: uid(), oz, at: new Date().toISOString() }] : [],
  };
}

export function toggleWorkout(log: DayLog, slot: 'workout1' | 'workout2'): DayLog {
  const current = log[slot];
  if (current.done) return { ...log, [slot]: { ...current, done: false } };
  return {
    ...log,
    [slot]: {
      ...current,
      done: true,
      durationMin: current.durationMin >= WORKOUT_MIN ? current.durationMin : WORKOUT_MIN,
      location: slot === 'workout2' ? 'outdoor' : current.location,
    },
  };
}

export function withPages(log: DayLog, pages: number): DayLog {
  const pagesRead = Math.max(0, Math.min(500, Math.round(Number.isFinite(pages) ? pages : 0)));
  return { ...log, pagesRead };
}

export function toggleReading(log: DayLog): DayLog {
  if (log.pagesRead >= READING_PAGES) return { ...log, pagesRead: 0 };
  return { ...log, pagesRead: READING_PAGES };
}

export function applySuggestion(log: DayLog, slot: 'workout1' | 'workout2', suggestion: WorkoutSuggestion): DayLog {
  const previous = log[slot];
  return {
    ...log,
    [slot]: {
      done: true,
      type: suggestion.workoutType,
      durationMin: suggestion.durationMin,
      location: slot === 'workout2' ? 'outdoor' : suggestion.location,
      note: previous.note.trim() ? previous.note : suggestionSummary(suggestion),
    },
  };
}
