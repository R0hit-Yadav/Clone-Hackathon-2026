const rtf = typeof Intl !== 'undefined' ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;
export function relTime(ts: number, now = Date.now()): string {
  const diff = (ts - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return 'just now';
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['minute', 60], ['hour', 3600], ['day', 86400], ['week', 604800], ['month', 2629800], ['year', 31557600]];
  let pick = units[0];
  for (const u of units) if (abs >= u[1]) pick = u;
  return rtf ? rtf.format(Math.round(diff / pick[1]), pick[0]) : new Date(ts).toLocaleDateString();
}
export function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
export function isOverdue(iso: string | null, status: string): boolean {
  if (!iso || status === 'done' || status === 'canceled') return false;
  return iso < new Date().toISOString().slice(0, 10);
}
