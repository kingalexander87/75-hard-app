import { READING_PAGES, WATER_OZ, WORKOUT_MIN, type DayLog } from '../model';

export interface RuleResult {
  id: 'workout1' | 'workout2' | 'diet' | 'alcohol' | 'water' | 'reading' | 'photo';
  label: string;
  met: boolean;
  hint: string;
}

export function ruleResults(log: DayLog): RuleResult[] {
  const workout1Met = log.workout1.done && log.workout1.durationMin >= WORKOUT_MIN;
  const workout2Met =
    log.workout2.done && log.workout2.durationMin >= WORKOUT_MIN && log.workout2.location === 'outdoor';
  const readingMet = log.pagesRead >= READING_PAGES;
  return [
    {
      id: 'workout1',
      label: 'Workout 1',
      met: workout1Met,
      hint: workout1Met ? `${log.workout1.durationMin} min · ${log.workout1.location}` : '45 minutes',
    },
    {
      id: 'workout2',
      label: 'Workout 2',
      met: workout2Met,
      hint: workout2Met ? `${log.workout2.durationMin} min outside` : '45 minutes outside',
    },
    {
      id: 'diet',
      label: 'Diet',
      met: log.dietFollowed,
      hint: log.dietFollowed ? 'Followed, no cheat meal' : 'No cheat meals',
    },
    {
      id: 'alcohol',
      label: 'No alcohol',
      met: log.noAlcohol,
      hint: log.noAlcohol ? 'None today' : 'Skip the drink',
    },
    {
      id: 'water',
      label: 'Water',
      met: log.waterOz >= WATER_OZ,
      hint: `${Math.round(log.waterOz)} / ${WATER_OZ} oz`,
    },
    {
      id: 'reading',
      label: 'Reading',
      met: readingMet,
      hint: log.pagesRead > 0 ? `${log.pagesRead} of ${READING_PAGES} pages` : `${READING_PAGES} pages of non-fiction`,
    },
    {
      id: 'photo',
      label: 'Photo',
      met: Boolean(log.photoId),
      hint: log.photoId ? 'Saved on this phone' : 'Progress photo',
    },
  ];
}

export function isDayComplete(log: DayLog | undefined | null): boolean {
  if (!log) return false;
  return ruleResults(log).every((rule) => rule.met);
}

export function coreDoneCount(log: DayLog): number {
  return ruleResults(log).filter((rule) => rule.met).length;
}
