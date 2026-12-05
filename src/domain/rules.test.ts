import { describe, expect, it } from 'vitest';
import { completeLog } from '../test/helpers';
import { emptyLog, toggleReading, toggleWorkout } from './logs';
import { coreDoneCount, isDayComplete, ruleResults } from './rules';

describe('75 Hard day rules', () => {
  it('accepts a day that meets every core rule', () => {
    const log = completeLog('2026-03-01', 'a');
    log.custom = { steps: { done: false, note: '' } };
    expect(isDayComplete(log)).toBe(true);
    expect(coreDoneCount(log)).toBe(7);
  });

  it('rejects incomplete water, reading, photo, duration, and an indoor second workout', () => {
    const log = completeLog('2026-03-01', 'a');
    expect(isDayComplete({ ...log, waterOz: 127 })).toBe(false);
    expect(isDayComplete({ ...log, pagesRead: 9 })).toBe(false);
    expect(isDayComplete({ ...log, photoId: null })).toBe(false);
    expect(isDayComplete({ ...log, workout1: { ...log.workout1, durationMin: 44 } })).toBe(false);
    expect(isDayComplete({ ...log, workout1: { ...log.workout1, done: false } })).toBe(false);
    expect(
      isDayComplete({
        ...log,
        workout2: { ...log.workout2, location: 'indoor' },
      }),
    ).toBe(false);
    expect(isDayComplete(undefined)).toBe(false);
  });

  it('lets both workouts be outdoors', () => {
    const log = completeLog('2026-03-01', 'a', {
      workout1: { done: true, type: 'Walk', durationMin: 50, location: 'outdoor', note: '' },
    });
    expect(ruleResults(log).every((rule) => rule.met)).toBe(true);
  });

  it('fills in 45 minutes and forces workout 2 outside when checked', () => {
    const base = emptyLog('2026-03-01', 'a', []);
    const first = toggleWorkout(base, 'workout1');
    expect(first.workout1.done).toBe(true);
    expect(first.workout1.durationMin).toBe(45);
    const second = toggleWorkout({ ...base, workout2: { ...base.workout2, location: 'indoor' } }, 'workout2');
    expect(second.workout2.location).toBe('outdoor');
    expect(second.workout2.durationMin).toBe(45);
  });

  it('treats 10 pages as the reading check and clears the count when unchecked', () => {
    const base = emptyLog('2026-03-01', 'a', []);
    const on = toggleReading(base);
    expect(on.pagesRead).toBe(10);
    expect(toggleReading(on).pagesRead).toBe(0);
  });
});
