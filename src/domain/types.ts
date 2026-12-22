/** Core domain model. Everything persisted lives in WorkspaceData. */

export type StatusId = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'canceled';

/** 0 = no priority, 1 = urgent … 4 = low (lower number sorts first, except 0). */
export type Priority = 0 | 1 | 2 | 3 | 4;

export interface Issue {
  id: string;
  number: number;
  title: string;
  description: string;
  status: StatusId;
  priority: Priority;
  assigneeId: string | null;
  labelIds: string[];
  projectId: string | null;
  dueDate: string | null; // ISO yyyy-mm-dd
  /** Fractional index used for manual ordering inside a status column. */
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface Member { id: string; name: string; initials: string; color: string }
export interface Label { id: string; name: string; color: string }
export interface Project { id: string; name: string; color: string }

export interface WorkspaceData {
  teamKey: string;
  nextNumber: number;
  issues: Record<string, Issue>;
  members: Member[];
  labels: Label[];
  projects: Project[];
}

export type ViewMode = 'list' | 'board';
export type SortKey = 'manual' | 'priority' | 'updated' | 'created' | 'due';

export interface Filters {
  query: string;
  statuses: StatusId[];
  priorities: Priority[];
  assignees: (string | 'none')[];
  labels: string[];
  projectId: string | null;
}

export const EMPTY_FILTERS: Filters = {
  query: '',
  statuses: [],
  priorities: [],
  assignees: [],
  labels: [],
  projectId: null,
};
