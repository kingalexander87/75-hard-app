import { describe, expect, it } from 'vitest';
import { addDays, diffDays, formatTimeLabel, missedLabel, todayISO } from './dates';

describe('dates', () => {
  it('adds days across a month boundary without UTC drift', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(diffDays('2026-03-01', '2026-03-04')).toBe(3);
  });

  it('formats a local calendar day, not the previous UTC day', () => {
    const evening = new Date(2026, 2, 4, 23, 30, 0);
    expect(todayISO(evening)).toBe('2026-03-04');
  });

  it('labels times and missed days', () => {
    expect(formatTimeLabel('07:00')).toBe('7:00 AM');
    expect(formatTimeLabel('17:30')).toBe('5:30 PM');
    expect(missedLabel(['2026-03-01', '2026-03-02', '2026-03-03'])).toContain('2 other days');
  });
});
