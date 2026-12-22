import { STATUSES } from '../domain/constants';
import { issueKey } from '../domain/ids';
import type { Filters, Issue, IssueType, Priority, Sort, StatusId, WorkspaceData } from '../domain/types';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Score an issue against a query. 0 = no match. Exact key beats everything. */
export function matchScore(issue: Issue, projectKey: string, query: string): number {
  const q = norm(query.trim());
  if (!q) return 1;
  const key = norm(issueKey(projectKey, issue.number));
  if (key === q || q === String(issue.number)) return 1000;
  if (key.startsWith(q)) return 500;
  const title = norm(issue.title);
  const desc = norm(issue.description);
  let score = 0;
  for (const t of q.split(/\s+/).filter(Boolean)) {
    if (title.startsWith(t)) score += 40;
    else if (new RegExp(`\\b${escapeRe(t)}`).test(title)) score += 25;
    else if (title.includes(t)) score += 12;
    else if (desc.includes(t)) score += 4;
    else return 0; // every token must match somewhere
  }
  return score;
}

export function filterIssues(data: WorkspaceData, f: Filters): Issue[] {
  return Object.values(data.issues).filter((i) => {
    if (f.onlyMine && i.assigneeId !== data.currentUserId) return false;
    if (f.statuses.length && !f.statuses.includes(i.status)) return false;
    if (f.types.length && !f.types.includes(i.type)) return false;
    if (f.priorities.length && !f.priorities.includes(i.priority)) return false;
    if (f.assignees.length && !f.assignees.includes(i.assigneeId ?? 'none')) return false;
    if (f.labels.length && !f.labels.some((l) => i.labelIds.includes(l))) return false;
    if (f.epicId && i.epicId !== f.epicId) return false;
    if (f.query && matchScore(i, data.projectKey, f.query) === 0) return false;
    return true;
  });
}

const statusRank = Object.fromEntries(STATUSES.map((s, i) => [s.id, i])) as Record<StatusId, number>;

export function sortIssues(issues: Issue[], sort: Sort, data?: WorkspaceData): Issue[] {
  const dir = sort.dir === 'asc' ? 1 : -1;
  const name = (id: string | null) => (id ? data?.members.find((m) => m.id === id)?.name ?? '' : '\uffff');
  const cmp: Record<Sort['key'], (a: Issue, b: Issue) => number> = {
    manual: (a, b) => a.sortOrder - b.sortOrder,
    key: (a, b) => a.number - b.number,
    title: (a, b) => a.title.localeCompare(b.title),
    status: (a, b) => statusRank[a.status] - statusRank[b.status],
    priority: (a, b) => a.priority - b.priority,
    assignee: (a, b) => name(a.assigneeId).localeCompare(name(b.assigneeId)),
    points: (a, b) => (a.points ?? -1) - (b.points ?? -1),
    due: (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
    updated: (a, b) => a.updatedAt - b.updatedAt,
    created: (a, b) => a.createdAt - b.createdAt,
  };
  return [...issues].sort((a, b) => cmp[sort.key](a, b) * dir || a.sortOrder - b.sortOrder);
}

export interface Group { status: StatusId; issues: Issue[] }
export function groupByStatus(issues: Issue[]): Group[] {
  return STATUSES.map((s) => ({ status: s.id, issues: issues.filter((i) => i.status === s.id).sort((a, b) => a.sortOrder - b.sortOrder) }));
}
export const flatten = (groups: Group[]) => groups.flatMap((g) => g.issues.map((i) => i.id));

export function activeFilterCount(f: Filters): number {
  return f.assignees.length + f.types.length + f.priorities.length + f.labels.length + f.statuses.length + (f.onlyMine ? 1 : 0);
}

/* ---------- Summary dashboard ---------- */

export interface Summary {
  doneLast7: number; updatedLast7: number; createdLast7: number; dueNext7: number;
  byStatus: { status: StatusId; count: number }[];
  byPriority: { priority: Priority; count: number }[];
  byType: { type: IssueType; count: number }[];
  workload: { memberId: string | null; count: number; points: number }[];
  total: number;
}

export function summarize(data: WorkspaceData, now = Date.now()): Summary {
  const week = 7 * 86_400_000;
  const all = Object.values(data.issues);
  const today = new Date(now).toISOString().slice(0, 10);
  const in7 = new Date(now + week).toISOString().slice(0, 10);
  const doneIds = new Set(data.activity.filter((a) => a.field === 'status' && a.to === 'done' && now - a.at < week).map((a) => a.issueId));
  const count = <K extends string | number>(keys: K[], get: (i: Issue) => K) => keys.map((k) => ({ k, n: all.filter((i) => get(i) === k).length }));
  const ids = [...data.members.map((m) => m.id), null];
  return {
    doneLast7: all.filter((i) => i.status === 'done' && doneIds.has(i.id)).length,
    updatedLast7: all.filter((i) => now - i.updatedAt < week).length,
    createdLast7: all.filter((i) => now - i.createdAt < week).length,
    dueNext7: all.filter((i) => i.status !== 'done' && i.dueDate && i.dueDate >= today && i.dueDate <= in7).length,
    byStatus: count(STATUSES.map((s) => s.id), (i) => i.status).map(({ k, n }) => ({ status: k, count: n })),
    byPriority: count([1, 2, 3, 4, 5] as Priority[], (i) => i.priority).map(({ k, n }) => ({ priority: k, count: n })),
    byType: count(['story', 'task', 'bug'] as IssueType[], (i) => i.type).map(({ k, n }) => ({ type: k, count: n })),
    workload: ids.map((id) => {
      const mine = all.filter((i) => i.assigneeId === id && i.status !== 'done');
      return { memberId: id, count: mine.length, points: mine.reduce((s, i) => s + (i.points ?? 0), 0) };
    }).filter((w) => w.count > 0).sort((a, b) => b.count - a.count),
    total: all.length,
  };
}
