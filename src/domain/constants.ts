import type { IssueType, Priority, StatusId } from './types';

export interface StatusMeta { id: StatusId; name: string; tone: 'neutral' | 'progress' | 'review' | 'success'; shortcut: string }
export const STATUSES: StatusMeta[] = [
  { id: 'todo', name: 'To Do', tone: 'neutral', shortcut: '1' },
  { id: 'in_progress', name: 'In Progress', tone: 'progress', shortcut: '2' },
  { id: 'in_review', name: 'In Review', tone: 'review', shortcut: '3' },
  { id: 'done', name: 'Done', tone: 'success', shortcut: '4' },
];
export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s])) as Record<StatusId, StatusMeta>;

export interface PriorityMeta { id: Priority; name: string; shortcut: string }
export const PRIORITIES: PriorityMeta[] = [
  { id: 1, name: 'Highest', shortcut: '1' },
  { id: 2, name: 'High', shortcut: '2' },
  { id: 3, name: 'Medium', shortcut: '3' },
  { id: 4, name: 'Low', shortcut: '4' },
  { id: 5, name: 'Lowest', shortcut: '5' },
];
export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((p) => [p.id, p])) as Record<Priority, PriorityMeta>;

export interface TypeMeta { id: IssueType; name: string }
export const ISSUE_TYPES: TypeMeta[] = [
  { id: 'story', name: 'Story' },
  { id: 'task', name: 'Task' },
  { id: 'bug', name: 'Bug' },
];
export const TYPE_BY_ID = Object.fromEntries(ISSUE_TYPES.map((t) => [t.id, t])) as Record<IssueType, TypeMeta>;

export const POINT_SCALE = [1, 2, 3, 5, 8, 13];
export const TITLE_MAX = 255;
export const DESCRIPTION_MAX = 8000;
export const COMMENT_MAX = 4000;
export const ACTIVITY_LIMIT = 600;
