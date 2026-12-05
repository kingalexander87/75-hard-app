import { describe, expect, it } from 'vitest';
import { completeLog } from '../test/helpers';
import { emptyLog } from './logs';
import {
  calendarCells,
  countComplete,
  dayNumber,
  displayDay,
  historyCells,
  isAttemptComplete,
  missedDates,
  streak,
} from './progress';
import type { Attempt } from '../model';

const attempt: Attempt = {
  id: 'a',
  number: 1,
  startDate: '2026-03-01',
  endDate: null,
  reason: 'active',
};

describe('progress', () => {
  it('numbers the days and caps the display at 75', () => {
    expect(dayNumber('2026-03-01', '2026-03-01')).toBe(1);
    expect(dayNumber('2026-03-01', '2026-03-12')).toBe(12);
    expect(displayDay('2026-03-01', '2026-06-01')).toBe(75);
  });

  it('treats yesterday as missed and leaves today open', () => {
    const logs = [completeLog('2026-03-01', 'a')];
    expect(missedDates('2026-03-01', '2026-03-03', logs)).toEqual(['2026-03-02']);
    expect(streak('2026-03-01', '2026-03-02', [completeLog('2026-03-01', 'a'), completeLog('2026-03-02', 'a')])).toBe(2);
    expect(streak('2026-03-01', '2026-03-03', logs)).toBe(0);
  });

  it('only looks inside the 75-day window', () => {
    const missed = missedDates('2026-01-01', '2026-06-01', []);
    expect(missed).toHaveLength(75);
    expect(missed[0]).toBe('2026-01-01');
    expect(missed.at(-1)).toBe('2026-03-16');
  });

  it('builds a 75-day calendar', () => {
    const cells = calendarCells('2026-03-01', '2026-03-02', [
      completeLog('2026-03-01', 'a'),
      { ...emptyLog('2026-03-02', 'a', []), waterOz: 8 },
    ]);
    expect(cells).toHaveLength(75);
    expect(cells[0]).toMatchObject({ day: 1, state: 'complete' });
    expect(cells[1]).toMatchObject({ day: 2, state: 'today', started: true });
    expect(cells[2]).toMatchObject({ state: 'future' });
  });

  it('keeps a restarted attempt’s history separate from completion', () => {
    const past: Attempt = { ...attempt, endDate: '2026-03-02', reason: 'restart' };
    const cells = historyCells(past, [completeLog('2026-03-01', 'a')]);
    expect(cells).toHaveLength(2);
    expect(countComplete([completeLog('2026-03-01', 'a')])).toBe(1);
    expect(cells[1]?.state).toBe('missed');
    expect(isAttemptComplete(attempt, [])).toBe(false);
  });
});
