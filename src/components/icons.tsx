import type { SVGProps } from 'react';
import type { Priority, StatusId } from '../domain/types';
import { STATUS_BY_ID } from '../domain/constants';

/** Hand-drawn 16px icon set (clean-room: no third-party/target assets). */
const base = (p: SVGProps<SVGSVGElement>) => ({ width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, ...p });
const S = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const Icon = {
  Plus: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M8 3v10M3 8h10" {...S} /></svg>,
  Search: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="7" cy="7" r="4.25" {...S} /><path d="m10.5 10.5 3 3" {...S} /></svg>,
  List: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 4h10M3 8h10M3 12h10" {...S} /></svg>,
  Board: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="2.5" y="3" width="3" height="10" rx="1" {...S} /><rect x="6.5" y="3" width="3" height="7" rx="1" {...S} /><rect x="10.5" y="3" width="3" height="5" rx="1" {...S} /></svg>,
  Filter: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 4h11M4.5 8h7M6.5 12h3" {...S} /></svg>,
  Close: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="m4 4 8 8M12 4l-8 8" {...S} /></svg>,
  Menu: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" {...S} /></svg>,
  Inbox: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 9.5 4 3.5h8l1.5 6v3h-11z M2.5 9.5h3l1 1.5h3l1-1.5h3" {...S} /></svg>,
  Undo: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5.5 4 3 6.5 5.5 9M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" {...S} /></svg>,
  Redo: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M10.5 4 13 6.5 10.5 9M13 6.5H6.5a3.5 3.5 0 0 0 0 7H9" {...S} /></svg>,
  Trash: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" {...S} /></svg>,
  Keyboard: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="1.5" y="4" width="13" height="8" rx="1.5" {...S} /><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 9.5h6" {...S} /></svg>,
  Sun: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="8" cy="8" r="2.75" {...S} /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" {...S} /></svg>,
  Moon: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z" {...S} /></svg>,
  Check: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="m3.5 8.5 3 3 6-7" {...S} /></svg>,
  Tag: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 2.5h5l6 6-5 5-6-6z" {...S} /><circle cx="5.5" cy="5.5" r=".8" fill="currentColor" /></svg>,
  User: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="8" cy="5.5" r="2.5" {...S} /><path d="M3 13.5c.7-2.3 2.6-3.5 5-3.5s4.3 1.2 5 3.5" {...S} /></svg>,
  Calendar: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" {...S} /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" {...S} /></svg>,
  Folder: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" {...S} /></svg>,
  Chevron: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="m6 4 4 4-4 4" {...S} /></svg>,
  Sort: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5" {...S} /></svg>,
  Reset: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5v3h3" {...S} /></svg>,
  Link: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.5.5M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.5-.5" {...S} /></svg>,
};

export function StatusIcon({ status, size = 14 }: { status: StatusId; size?: number }) {
  const color = STATUS_BY_ID[status].color;
  const r = 5.5;
  const c = 2 * Math.PI * 2.75;
  const fill = { backlog: 0, todo: 0, in_progress: 0.5, in_review: 0.75, done: 1, canceled: 1 }[status];
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-label={STATUS_BY_ID[status].name} role="img" style={{ color, flex: 'none' }}>
      <circle cx="7" cy="7" r={r} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={status === 'backlog' ? '1.4 1.6' : undefined} />
      {status === 'done' ? (
        <><circle cx="7" cy="7" r="5.5" fill="currentColor" /><path d="m4.6 7.2 1.6 1.6 3.2-3.4" stroke="var(--bg)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>
      ) : status === 'canceled' ? (
        <><circle cx="7" cy="7" r="5.5" fill="currentColor" /><path d="m5 5 4 4M9 5 5 9" stroke="var(--bg)" strokeWidth="1.5" strokeLinecap="round" /></>
      ) : fill > 0 ? (
        <circle cx="7" cy="7" r="2.75" fill="none" stroke="currentColor" strokeWidth="5.5" strokeDasharray={`${c * fill} ${c}`} transform="rotate(-90 7 7)" />
      ) : null}
    </svg>
  );
}

export function PriorityIcon({ priority, size = 14 }: { priority: Priority; size?: number }) {
  const label = ['No priority', 'Urgent', 'High', 'Medium', 'Low'][priority];
  if (priority === 0) return <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} style={{ color: 'var(--fg-3)', flex: 'none' }}><path d="M2.5 7h2M6 7h2M9.5 7h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
  if (priority === 1) return <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} style={{ color: 'var(--urgent)', flex: 'none' }}><rect x="1.5" y="1.5" width="11" height="11" rx="3" fill="currentColor" /><path d="M7 4v3.6" stroke="var(--bg)" strokeWidth="1.6" strokeLinecap="round" /><circle cx="7" cy="9.8" r=".9" fill="var(--bg)" /></svg>;
  const bars = 5 - priority; // high=3, medium=2, low=1
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} style={{ color: 'var(--fg-2)', flex: 'none' }}>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={2 + i * 3.75} y={10 - i * 3} width="2.5" height={2.5 + i * 3} rx=".8" fill="currentColor" opacity={i < bars ? 1 : 0.25} />
      ))}
    </svg>
  );
}
