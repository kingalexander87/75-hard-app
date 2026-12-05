export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffDays(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function minISO(a: string, b: string): string {
  return a < b ? a : b;
}

function formatWith(iso: string, options: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(
    new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)),
  );
}

export function formatPretty(iso: string): string {
  return formatWith(iso, { month: 'short', day: 'numeric' });
}

export function formatLong(iso: string): string {
  return formatWith(iso, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function formatTimeLabel(hhmm: string): string {
  const [hStr, minStr] = hhmm.split(':');
  let h = Number(hStr);
  const m = minStr ?? '00';
  if (!Number.isFinite(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  h %= 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${suffix}`;
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function firstName(name: string): string {
  const part = name.trim().split(/\s+/)[0];
  return part || 'there';
}

export function currentHHMM(now = new Date()): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function missedLabel(dates: string[]): string {
  if (dates.length === 0) return '';
  if (dates.length === 1) return formatLong(dates[0] ?? '');
  if (dates.length === 2) return `${formatPretty(dates[0] ?? '')} and ${formatPretty(dates[1] ?? '')}`;
  return `${formatPretty(dates[0] ?? '')} and ${dates.length - 1} other days`;
}
