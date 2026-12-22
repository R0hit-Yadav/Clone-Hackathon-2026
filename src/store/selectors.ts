import { STATUSES } from '../domain/constants';
import type { Filters, Issue, SortKey, StatusId, WorkspaceData } from '../domain/types';
import { issueKey } from '../domain/ids';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

/** Score an issue against a query. 0 = no match. Exact key match wins. */
export function matchScore(issue: Issue, teamKey: string, query: string): number {
  const q = norm(query.trim());
  if (!q) return 1;
  const key = norm(issueKey(teamKey, issue.number));
  if (key === q) return 1000;
  if (key.startsWith(q)) return 500;
  const title = norm(issue.title);
  const desc = norm(issue.description);
  const tokens = q.split(/\s+/).filter(Boolean);
  let score = 0;
  for (const t of tokens) {
    if (title.startsWith(t)) score += 40;
    else if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) score += 25;
    else if (title.includes(t)) score += 12;
    else if (desc.includes(t)) score += 4;
    else return 0; // every token must match somewhere
  }
  return score;
}

export function filterIssues(data: WorkspaceData, f: Filters): Issue[] {
  return Object.values(data.issues).filter((i) => {
    if (f.statuses.length && !f.statuses.includes(i.status)) return false;
    if (f.priorities.length && !f.priorities.includes(i.priority)) return false;
    if (f.assignees.length && !f.assignees.includes(i.assigneeId ?? 'none')) return false;
    if (f.labels.length && !f.labels.some((l) => i.labelIds.includes(l))) return false;
    if (f.projectId && i.projectId !== f.projectId) return false;
    if (f.query && matchScore(i, data.teamKey, f.query) === 0) return false;
    return true;
  });
}

const prioRank = (p: number) => (p === 0 ? 5 : p);

export function sortIssues(issues: Issue[], sort: SortKey): Issue[] {
  const arr = [...issues];
  switch (sort) {
    case 'priority': return arr.sort((a, b) => prioRank(a.priority) - prioRank(b.priority) || a.sortOrder - b.sortOrder);
    case 'updated': return arr.sort((a, b) => b.updatedAt - a.updatedAt);
    case 'created': return arr.sort((a, b) => b.createdAt - a.createdAt);
    case 'due': return arr.sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.sortOrder - b.sortOrder);
    default: return arr.sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export interface Group { status: StatusId; issues: Issue[] }

export function groupByStatus(issues: Issue[], sort: SortKey, hideEmpty = false): Group[] {
  const groups = STATUSES.map((s) => ({ status: s.id, issues: sortIssues(issues.filter((i) => i.status === s.id), sort) }));
  return hideEmpty ? groups.filter((g) => g.issues.length) : groups;
}

/** Flattened visual order — drives J/K navigation in both list and board. */
export function visualOrder(groups: Group[]): string[] {
  return groups.flatMap((g) => g.issues.map((i) => i.id));
}

export function activeFilterCount(f: Filters): number {
  return f.statuses.length + f.priorities.length + f.assignees.length + f.labels.length + (f.projectId ? 1 : 0);
}
