/** Core domain model. Everything persisted lives in WorkspaceData. */

export type StatusId = 'todo' | 'in_progress' | 'in_review' | 'done';
export type IssueType = 'story' | 'task' | 'bug';
/** 1 = Highest … 5 = Lowest (Medium = 3 is the default). */
export type Priority = 1 | 2 | 3 | 4 | 5;

export interface Issue {
  id: string;
  number: number;
  type: IssueType;
  title: string;
  description: string;
  status: StatusId;
  priority: Priority;
  assigneeId: string | null;
  reporterId: string;
  labelIds: string[];
  epicId: string | null;
  points: number | null;
  dueDate: string | null; // yyyy-mm-dd
  /** Fractional index for manual ordering inside a status column. */
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface Member { id: string; name: string; initials: string; color: string; role: string }
export interface Label { id: string; name: string; color: string }
export interface Epic { id: string; name: string; color: string }

export interface Comment { id: string; issueId: string; authorId: string; body: string; createdAt: number; editedAt: number | null }

export type ActivityField = 'status' | 'priority' | 'assigneeId' | 'title' | 'description' | 'labelIds' | 'epicId' | 'points' | 'dueDate' | 'type';
export interface Activity {
  id: string;
  issueId: string;
  actorId: string;
  at: number;
  kind: 'created' | 'field';
  field?: ActivityField;
  from?: string | null;
  to?: string | null;
}

export interface WorkspaceData {
  projectKey: string;
  projectName: string;
  currentUserId: string;
  nextNumber: number;
  issues: Record<string, Issue>;
  members: Member[];
  labels: Label[];
  epics: Epic[];
  comments: Record<string, Comment>;
  activity: Activity[];
}

export type ViewMode = 'summary' | 'board' | 'list';
export type SortKey = 'manual' | 'key' | 'title' | 'status' | 'priority' | 'assignee' | 'points' | 'due' | 'updated' | 'created';
export interface Sort { key: SortKey; dir: 'asc' | 'desc' }

export interface Filters {
  query: string;
  assignees: (string | 'none')[];
  types: IssueType[];
  priorities: Priority[];
  labels: string[];
  statuses: StatusId[];
  epicId: string | null;
  onlyMine: boolean;
}

export const EMPTY_FILTERS: Filters = {
  query: '', assignees: [], types: [], priorities: [], labels: [], statuses: [], epicId: null, onlyMine: false,
};
