import { describe, expect, it } from 'vitest';
import { isDue, reminderSatisfied } from './reminders';
import { completeLog } from '../test/helpers';

describe('reminders', () => {
  it('is due only inside the grace window', () => {
    const now = new Date(2026, 2, 4, 12, 5, 0);
    expect(isDue(now, '12:00')).toBe(true);
    expect(isDue(now, '11:40')).toBe(false);
    expect(isDue(now, '12:20')).toBe(false);
  });

  it('skips a water reminder once the gallon is logged', () => {
    const log = completeLog('2026-03-04', 'a', { waterOz: 128 });
    expect(reminderSatisfied('water', log)).toBe(true);
    expect(reminderSatisfied('water', { ...log, waterOz: 40 })).toBe(false);
  });
});
