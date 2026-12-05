import { draftProfile } from '../data/defaults';
import { emptyLog } from '../domain/logs';
import type { DayLog, Profile } from '../model';

export function sampleProfile(overrides: Partial<Profile> = {}): Profile {
  const base = draftProfile('2026-03-01');
  return {
    ...base,
    name: 'Sam',
    dietDescription: 'Simple home meals',
    foodsToAvoid: 'Peanuts',
    mainGoal: 'Feel stronger',
    ...overrides,
    equipment: { ...base.equipment, ...overrides.equipment },
  };
}

export function completeLog(date: string, attemptId: string, overrides: Partial<DayLog> = {}): DayLog {
  return {
    ...emptyLog(date, attemptId, []),
    workout1: { done: true, type: 'Strength', durationMin: 45, location: 'indoor', note: '' },
    workout2: { done: true, type: 'Walk', durationMin: 45, location: 'outdoor', note: '' },
    dietFollowed: true,
    noAlcohol: true,
    waterOz: 128,
    pagesRead: 10,
    bookTitle: 'A book',
    photoId: 'photo-1',
    ...overrides,
  };
}
