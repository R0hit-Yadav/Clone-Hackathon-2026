import type { ReactNode } from 'react';
import { STATUS_BY_ID } from '../domain/constants';
import type { Member, StatusId, WorkspaceData } from '../domain/types';
import { Icon } from './icons';

export function Avatar({ member, size = 24, ring }: { member: Member | null | undefined; size?: number; ring?: boolean }) {
  if (!member) {
    return (
      <span className="avatar avatar--empty" style={{ width: size, height: size }} role="img" aria-label="Unassigned" title="Unassigned">
        <Icon.User width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} />
      </span>
    );
  }
  return (
    <span className={`avatar ${ring ? 'avatar--ring' : ''}`} role="img" aria-label={member.name} title={member.name}
      style={{ width: size, height: size, background: member.color, fontSize: Math.max(9, Math.round(size * 0.4)) }}>
      {member.initials}
    </span>
  );
}

export function Lozenge({ status, interactive, chevron }: { status: StatusId; interactive?: boolean; chevron?: boolean }) {
  const s = STATUS_BY_ID[status];
  return (
    <span className={`lozenge lozenge--${s.tone} ${interactive ? 'is-interactive' : ''}`}>
      {s.name}
      {chevron && <Icon.ChevronDown width={12} height={12} />}
    </span>
  );
}

export function LabelTag({ name, color }: { name: string; color: string }) {
  return <span className="tag"><span className="tag__dot" style={{ background: color }} />{name}</span>;
}

export function EpicTag({ name, color }: { name: string; color: string }) {
  return <span className="epic-tag" style={{ ['--epic' as string]: color }}>{name}</span>;
}

export function Points({ value }: { value: number | null }) {
  if (value === null) return null;
  return <span className="points" title={`${value} story points`}>{value}</span>;
}

export const memberOf = (data: WorkspaceData, id: string | null) => (id ? data.members.find((m) => m.id === id) ?? null : null);

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return <span className="tip" data-tip={label}>{children}</span>;
}

/* ---------- time formatting ---------- */
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function relTime(ts: number, now = Date.now()): string {
  const diff = (ts - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return 'just now';
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['minute', 60], ['hour', 3600], ['day', 86400], ['week', 604800], ['month', 2629800], ['year', 31557600]];
  let pick = units[0];
  for (const u of units) if (abs >= u[1]) pick = u;
  return rtf.format(Math.round(diff / pick[1]), pick[0]);
}
export function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' });
}
export function longDateTime(ts: number): string {
  return new Date(ts).toLocaleString('en', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function dueState(iso: string | null, status: StatusId): 'overdue' | 'soon' | null {
  if (!iso || status === 'done') return null;
  const today = new Date().toISOString().slice(0, 10);
  if (iso < today) return 'overdue';
  const soon = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  return iso <= soon ? 'soon' : null;
}
