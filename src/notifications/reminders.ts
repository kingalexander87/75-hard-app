import { READING_PAGES, WATER_OZ, WORKOUT_MIN, type DayLog, type Reminder } from '../model';

const firedKey = (date: string) => `75h.fired.${date}`;

export function reminderPlatform(): 'ios' | 'notifications' | 'in-app' {
  if (typeof navigator === 'undefined') return 'in-app';
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) return 'ios';
  if (typeof Notification !== 'undefined') return 'notifications';
  return 'in-app';
}

export function isDue(now: Date, hhmm: string, graceMinutes = 15): boolean {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
  const scheduled = new Date(now);
  scheduled.setHours(h ?? 0, m ?? 0, 0, 0);
  const delta = now.getTime() - scheduled.getTime();
  return delta >= 0 && delta < graceMinutes * 60 * 1000;
}

export function wasFired(date: string, id: string): boolean {
  try {
    const raw = localStorage.getItem(firedKey(date));
    const ids = raw ? (JSON.parse(raw) as string[]) : [];
    return ids.includes(id);
  } catch {
    return false;
  }
}

export function markFired(date: string, id: string): void {
  let ids: string[] = [];
  try {
    const raw = localStorage.getItem(firedKey(date));
    ids = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    ids = [];
  }
  if (!ids.includes(id)) ids.push(id);
  localStorage.setItem(firedKey(date), JSON.stringify(ids));
}

export function reminderSatisfied(id: string, log: DayLog | null): boolean {
  if (!log) return false;
  if (id === 'workout') return log.workout1.done && log.workout1.durationMin >= WORKOUT_MIN;
  if (id === 'water') return log.waterOz >= WATER_OZ;
  if (id === 'outdoor') {
    return log.workout2.done && log.workout2.location === 'outdoor' && log.workout2.durationMin >= WORKOUT_MIN;
  }
  if (id === 'evening') return log.pagesRead >= READING_PAGES && Boolean(log.photoId);
  return false;
}

export async function showSystemNotification(title: string, body: string): Promise<void> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const icon = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, { body, icon, tag: '75-hard-reminder' });
      return;
    }
  } catch {
    // Fall through to a page notification.
  }
  try {
    new Notification(title, { body, icon });
  } catch {
    // The in-app banner still shows.
  }
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.requestPermission();
}

export type { Reminder };
