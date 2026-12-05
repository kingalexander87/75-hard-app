import { addDays, diffDays, minISO } from './dates';
import { isDayComplete } from './rules';
import { CHALLENGE_DAYS, type Attempt, type DayLog } from '../model';

export function logsForAttempt(logs: DayLog[], attemptId: string): DayLog[] {
  return logs.filter((log) => log.attemptId === attemptId);
}

export function currentAttempt(attempts: Attempt[]): Attempt | null {
  return attempts.length ? (attempts[attempts.length - 1] ?? null) : null;
}

export function dayNumber(startDate: string, onDate: string): number {
  return diffDays(startDate, onDate) + 1;
}

export function displayDay(startDate: string, onDate: string): number {
  return Math.min(CHALLENGE_DAYS, Math.max(1, dayNumber(startDate, onDate)));
}

function byDate(logs: DayLog[]): Map<string, DayLog> {
  const map = new Map<string, DayLog>();
  for (const log of logs) map.set(log.date, log);
  return map;
}

export function missedDates(startDate: string, today: string, logs: DayLog[]): string[] {
  const index = byDate(logs);
  const lastDay = addDays(startDate, CHALLENGE_DAYS - 1);
  const through = minISO(addDays(today, -1), lastDay);
  if (through < startDate) return [];
  const missed: string[] = [];
  for (let date = startDate; date <= through; date = addDays(date, 1)) {
    if (!isDayComplete(index.get(date))) missed.push(date);
  }
  return missed;
}

export function streak(startDate: string, today: string, logs: DayLog[]): number {
  const index = byDate(logs);
  let cursor = isDayComplete(index.get(today)) ? today : addDays(today, -1);
  let count = 0;
  while (cursor >= startDate && isDayComplete(index.get(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
    if (count > CHALLENGE_DAYS) break;
  }
  return count;
}

export function hasAnyProgress(log: DayLog | undefined): boolean {
  if (!log) return false;
  if (log.workout1.done || log.workout1.type.trim() || log.workout1.durationMin > 0 || log.workout1.note.trim()) {
    return true;
  }
  if (log.workout2.done || log.workout2.type.trim() || log.workout2.durationMin > 0 || log.workout2.note.trim()) {
    return true;
  }
  if (log.dietFollowed || log.meals.length > 0 || log.dietNote.trim()) return true;
  if (log.noAlcohol || log.alcoholNote.trim()) return true;
  if (log.waterOz > 0 || log.waterNote.trim()) return true;
  if (log.pagesRead > 0 || log.bookTitle.trim() || log.readingNote.trim()) return true;
  if (log.photoId || log.photoNote.trim()) return true;
  return Object.values(log.custom).some((item) => item.done || item.note.trim());
}

export type CellState = 'future' | 'today' | 'complete' | 'missed';

export interface CalendarCell {
  date: string;
  day: number;
  state: CellState;
  started: boolean;
}

export function calendarCells(startDate: string, today: string, logs: DayLog[]): CalendarCell[] {
  const index = byDate(logs);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < CHALLENGE_DAYS; i += 1) {
    const date = addDays(startDate, i);
    const log = index.get(date);
    const complete = isDayComplete(log);
    let state: CellState;
    if (date > today) state = 'future';
    else if (complete) state = 'complete';
    else if (date === today) state = 'today';
    else state = 'missed';
    cells.push({ date, day: i + 1, state, started: hasAnyProgress(log) });
  }
  return cells;
}

export function historyCells(attempt: Attempt, logs: DayLog[]): CalendarCell[] {
  const end = attempt.endDate && attempt.endDate >= attempt.startDate ? attempt.endDate : attempt.startDate;
  const count = Math.min(CHALLENGE_DAYS, diffDays(attempt.startDate, end) + 1);
  const index = byDate(logs);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < count; i += 1) {
    const date = addDays(attempt.startDate, i);
    const log = index.get(date);
    const complete = isDayComplete(log);
    cells.push({
      date,
      day: i + 1,
      state: complete ? 'complete' : 'missed',
      started: hasAnyProgress(log),
    });
  }
  return cells;
}

export function countComplete(logs: DayLog[]): number {
  return logs.filter((log) => isDayComplete(log)).length;
}

export function isAttemptComplete(attempt: Attempt, logs: DayLog[]): boolean {
  if (attempt.reason === 'completed') return true;
  const index = byDate(logs);
  for (let i = 0; i < CHALLENGE_DAYS; i += 1) {
    if (!isDayComplete(index.get(addDays(attempt.startDate, i)))) return false;
  }
  return true;
}
