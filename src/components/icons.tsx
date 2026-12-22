import type { SVGProps } from 'react';
import type { IssueType, Priority } from '../domain/types';
import { PRIORITY_BY_ID, TYPE_BY_ID } from '../domain/constants';

/** Hand-drawn 16px icon set (clean-room: no third-party or target assets). */
type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({ width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true as const, focusable: false as const, ...p });
const S = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const Icon = {
  Plus: (p: P) => <svg {...base(p)}><path d="M8 3.25v9.5M3.25 8h9.5" {...S} /></svg>,
  Search: (p: P) => <svg {...base(p)}><circle cx="7.25" cy="7.25" r="4.5" {...S} /><path d="m10.75 10.75 3 3" {...S} /></svg>,
  Close: (p: P) => <svg {...base(p)}><path d="m4.25 4.25 7.5 7.5m0-7.5-7.5 7.5" {...S} /></svg>,
  Check: (p: P) => <svg {...base(p)}><path d="m3.5 8.25 3 3 6-6.5" {...S} /></svg>,
  ChevronDown: (p: P) => <svg {...base(p)}><path d="m4.5 6.25 3.5 3.5 3.5-3.5" {...S} /></svg>,
  ChevronRight: (p: P) => <svg {...base(p)}><path d="m6.25 4.5 3.5 3.5-3.5 3.5" {...S} /></svg>,
  ChevronLeft: (p: P) => <svg {...base(p)}><path d="M9.75 4.5 6.25 8l3.5 3.5" {...S} /></svg>,
  ArrowUp: (p: P) => <svg {...base(p)}><path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" {...S} /></svg>,
  ArrowDown: (p: P) => <svg {...base(p)}><path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" {...S} /></svg>,
  Board: (p: P) => <svg {...base(p)}><rect x="2" y="2.75" width="12" height="10.5" rx="2" {...S} /><path d="M6 2.75v10.5M10 2.75v10.5" {...S} /></svg>,
  List: (p: P) => <svg {...base(p)}><path d="M5.5 4h8M5.5 8h8M5.5 12h8" {...S} /><circle cx="2.75" cy="4" r=".75" fill="currentColor" /><circle cx="2.75" cy="8" r=".75" fill="currentColor" /><circle cx="2.75" cy="12" r=".75" fill="currentColor" /></svg>,
  Summary: (p: P) => <svg {...base(p)}><circle cx="8" cy="8" r="5.75" {...S} /><path d="M8 2.25V8l4.25 3.75" {...S} /></svg>,
  Filter: (p: P) => <svg {...base(p)}><path d="M2.5 4h11M4.75 8h6.5M7 12h2" {...S} /></svg>,
  Sidebar: (p: P) => <svg {...base(p)}><rect x="2" y="2.75" width="12" height="10.5" rx="2" {...S} /><path d="M6.25 2.75v10.5" {...S} /></svg>,
  Menu: (p: P) => <svg {...base(p)}><path d="M2.5 4.25h11M2.5 8h11M2.5 11.75h11" {...S} /></svg>,
  More: (p: P) => <svg {...base(p)}><circle cx="3.5" cy="8" r="1.1" fill="currentColor" /><circle cx="8" cy="8" r="1.1" fill="currentColor" /><circle cx="12.5" cy="8" r="1.1" fill="currentColor" /></svg>,
  Undo: (p: P) => <svg {...base(p)}><path d="M5.5 4 3 6.5 5.5 9M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" {...S} /></svg>,
  Redo: (p: P) => <svg {...base(p)}><path d="M10.5 4 13 6.5 10.5 9M13 6.5H6.5a3.5 3.5 0 0 0 0 7H9" {...S} /></svg>,
  Trash: (p: P) => <svg {...base(p)}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" {...S} /></svg>,
  Link: (p: P) => <svg {...base(p)}><path d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.5.5M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.5-.5" {...S} /></svg>,
  Keyboard: (p: P) => <svg {...base(p)}><rect x="1.5" y="4" width="13" height="8" rx="1.5" {...S} /><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 9.5h6" {...S} /></svg>,
  Help: (p: P) => <svg {...base(p)}><circle cx="8" cy="8" r="5.75" {...S} /><path d="M6.4 6.3a1.7 1.7 0 0 1 3.3.5c0 1.1-1.7 1.5-1.7 2.4" {...S} /><circle cx="8" cy="11.2" r=".75" fill="currentColor" /></svg>,
  Sun: (p: P) => <svg {...base(p)}><circle cx="8" cy="8" r="2.75" {...S} /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" {...S} /></svg>,
  Moon: (p: P) => <svg {...base(p)}><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z" {...S} /></svg>,
  Tag: (p: P) => <svg {...base(p)}><path d="M2.5 2.5h5l6 6-5 5-6-6z" {...S} /><circle cx="5.5" cy="5.5" r=".8" fill="currentColor" /></svg>,
  User: (p: P) => <svg {...base(p)}><circle cx="8" cy="5.5" r="2.5" {...S} /><path d="M3 13.5c.7-2.3 2.6-3.5 5-3.5s4.3 1.2 5 3.5" {...S} /></svg>,
  Calendar: (p: P) => <svg {...base(p)}><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" {...S} /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" {...S} /></svg>,
  Bolt: (p: P) => <svg {...base(p)}><path d="M9 1.75 3.75 9h4l-.75 5.25L12.25 7h-4z" {...S} /></svg>,
  Comment: (p: P) => <svg {...base(p)}><path d="M2.75 3.75h10.5v7h-6l-3 2.5v-2.5h-1.5z" {...S} /></svg>,
  Clock: (p: P) => <svg {...base(p)}><circle cx="8" cy="8" r="5.75" {...S} /><path d="M8 4.75V8l2 1.5" {...S} /></svg>,
  Reset: (p: P) => <svg {...base(p)}><path d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5v3h3" {...S} /></svg>,
  Inbox: (p: P) => <svg {...base(p)}><path d="M2.5 9.5 4 3.5h8l1.5 6v3h-11z M2.5 9.5h3l1 1.5h3l1-1.5h3" {...S} /></svg>,
  Sort: (p: P) => <svg {...base(p)}><path d="M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5" {...S} /></svg>,
  Grip: (p: P) => <svg {...base(p)}><circle cx="6" cy="4" r="1" fill="currentColor" /><circle cx="10" cy="4" r="1" fill="currentColor" /><circle cx="6" cy="8" r="1" fill="currentColor" /><circle cx="10" cy="8" r="1" fill="currentColor" /><circle cx="6" cy="12" r="1" fill="currentColor" /><circle cx="10" cy="12" r="1" fill="currentColor" /></svg>,
  Edit: (p: P) => <svg {...base(p)}><path d="m10.5 3 2.5 2.5-7 7H3.5V10z" {...S} /></svg>,
};

/** Issue type glyphs: a coloured rounded tile with a white mark. */
export function TypeIcon({ type, size = 16 }: { type: IssueType; size?: number }) {
  const fill = { story: 'var(--type-story)', task: 'var(--type-task)', bug: 'var(--type-bug)' }[type];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={TYPE_BY_ID[type].name} style={{ flex: 'none' }}>
      <rect x="1" y="1" width="14" height="14" rx="3" fill={fill} />
      {type === 'story' && <path d="M5.5 4.25h5v7.5L8 10.1l-2.5 1.65z" fill="#fff" />}
      {type === 'task' && <path d="m4.6 8.2 2.2 2.2 4.6-4.8" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {type === 'bug' && <circle cx="8" cy="8" r="3" fill="#fff" />}
    </svg>
  );
}

/** Priority: chevrons up (red/orange), bars (medium), chevrons down (blue). */
export function PriorityIcon({ priority, size = 16 }: { priority: Priority; size?: number }) {
  const color = { 1: 'var(--prio-highest)', 2: 'var(--prio-high)', 3: 'var(--prio-medium)', 4: 'var(--prio-low)', 5: 'var(--prio-low)' }[priority];
  const st = { stroke: color, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={`${PRIORITY_BY_ID[priority].name} priority`} style={{ flex: 'none' }}>
      {priority === 1 && <><path d="m3.5 8 4.5-4 4.5 4" {...st} /><path d="m3.5 12 4.5-4 4.5 4" {...st} /></>}
      {priority === 2 && <path d="m3.5 10 4.5-4 4.5 4" {...st} />}
      {priority === 3 && <><path d="M3.5 6.25h9" {...st} /><path d="M3.5 9.75h9" {...st} /></>}
      {priority === 4 && <path d="m3.5 6 4.5 4 4.5-4" {...st} />}
      {priority === 5 && <><path d="m3.5 4 4.5 4 4.5-4" {...st} /><path d="m3.5 8 4.5 4 4.5-4" {...st} /></>}
    </svg>
  );
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--brand)" />
      <path d="M9 10.5h14M9 16h9M9 21.5h5" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="22.5" cy="21.5" r="2.4" fill="#fff" />
    </svg>
  );
}
