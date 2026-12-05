import { useEffect, useRef, useState } from 'react';
import {
  isDue,
  markFired,
  reminderSatisfied,
  showSystemNotification,
  wasFired,
} from './reminders';
import type { DayLog, Reminder, Settings } from '../model';

export function useReminders(settings: Settings, log: DayLog | null, today: string) {
  const [banner, setBanner] = useState<Reminder | null>(null);
  const logRef = useRef(log);
  logRef.current = log;
  const signature = log
    ? `${log.workout1.done}:${log.workout1.durationMin}:${log.workout2.done}:${log.waterOz}:${log.pagesRead}:${log.photoId}`
    : 'none';

  useEffect(() => {
    if (!settings.remindersEnabled) {
      setBanner(null);
      return;
    }
    const tick = () => {
      const now = new Date();
      for (const reminder of settings.reminders) {
        if (!reminder.enabled || !isDue(now, reminder.time)) continue;
        if (wasFired(today, reminder.id)) continue;
        if (reminderSatisfied(reminder.id, logRef.current)) {
          markFired(today, reminder.id);
          continue;
        }
        markFired(today, reminder.id);
        setBanner(reminder);
        void showSystemNotification('75 Hard', reminder.body);
        return;
      }
    };
    tick();
    const id = window.setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [settings, today, signature]);

  return { banner, dismiss: () => setBanner(null) };
}
