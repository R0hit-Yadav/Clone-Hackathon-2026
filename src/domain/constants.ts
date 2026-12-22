import type { Priority, StatusId } from './types';

export interface StatusMeta { id: StatusId; name: string; color: string; shortcut: string }
export const STATUSES: StatusMeta[] = [
  { id: 'backlog', name: 'Backlog', color: 'var(--st-backlog)', shortcut: '1' },
  { id: 'todo', name: 'Todo', color: 'var(--st-todo)', shortcut: '2' },
  { id: 'in_progress', name: 'In Progress', color: 'var(--st-progress)', shortcut: '3' },
  { id: 'in_review', name: 'In Review', color: 'var(--st-review)', shortcut: '4' },
  { id: 'done', name: 'Done', color: 'var(--st-done)', shortcut: '5' },
  { id: 'canceled', name: 'Canceled', color: 'var(--st-canceled)', shortcut: '6' },
];
export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s])) as Record<StatusId, StatusMeta>;

export interface PriorityMeta { id: Priority; name: string; shortcut: string }
export const PRIORITIES: PriorityMeta[] = [
  { id: 0, name: 'No priority', shortcut: '0' },
  { id: 1, name: 'Urgent', shortcut: '1' },
  { id: 2, name: 'High', shortcut: '2' },
  { id: 3, name: 'Medium', shortcut: '3' },
  { id: 4, name: 'Low', shortcut: '4' },
];
export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((p) => [p.id, p])) as Record<Priority, PriorityMeta>;

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
