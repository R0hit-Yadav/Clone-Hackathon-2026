import { ACTIVITY_LIMIT } from '../domain/constants';
import type { Activity, ActivityField, Comment, Issue, StatusId, WorkspaceData } from '../domain/types';

export type IssuePatch = Partial<Omit<Issue, 'id' | 'number' | 'createdAt' | 'updatedAt' | 'sortOrder'>>;
export type NewIssue = Omit<Issue, 'number' | 'sortOrder' | 'createdAt' | 'updatedAt'>;

export type Action =
  | { type: 'issue/create'; issue: NewIssue; now: number; position?: 'top' | 'bottom' }
  | { type: 'issue/update'; ids: string[]; patch: IssuePatch; now: number }
  | { type: 'issue/toggleLabel'; ids: string[]; labelId: string; now: number }
  | { type: 'issue/move'; id: string; status: StatusId; beforeId: string | null; now: number }
  | { type: 'issue/delete'; ids: string[] }
  | { type: 'comment/add'; comment: Comment }
  | { type: 'comment/edit'; id: string; body: string; now: number }
  | { type: 'comment/delete'; id: string }
  | { type: 'workspace/replace'; data: WorkspaceData };

const TRACKED: ActivityField[] = ['status', 'priority', 'assigneeId', 'title', 'description', 'labelIds', 'epicId', 'points', 'dueDate', 'type'];

function column(data: WorkspaceData, status: StatusId, excludeId?: string): Issue[] {
  return Object.values(data.issues)
    .filter((i) => i.status === status && i.id !== excludeId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

const str = (v: unknown): string | null => (v === null || v === undefined ? null : Array.isArray(v) ? v.join(',') : String(v));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function withActivity(data: WorkspaceData, entries: Activity[]): Activity[] {
  if (!entries.length) return data.activity;
  const next = data.activity.concat(entries);
  return next.length > ACTIVITY_LIMIT ? next.slice(next.length - ACTIVITY_LIMIT) : next;
}

/** Description edits are frequent and noisy — collapse consecutive edits by the same actor within 10 minutes. */
function mergeActivity(prev: Activity[], entry: Activity): Activity[] {
  const last = prev[prev.length - 1];
  if (last && last.kind === 'field' && last.issueId === entry.issueId && last.field === entry.field && last.actorId === entry.actorId
    && (entry.field === 'description' || entry.field === 'title') && entry.at - last.at < 600_000) {
    return [...prev.slice(0, -1), { ...last, to: entry.to, at: entry.at }];
  }
  return [...prev, entry];
}

/**
 * Pure reducer. Never mutates; untouched issues keep identity so memoised
 * rows/cards skip re-render and undo snapshots share structure.
 */
export function reduce(data: WorkspaceData, action: Action): WorkspaceData {
  const actor = data.currentUserId;
  switch (action.type) {
    case 'issue/create': {
      const col = column(data, action.issue.status);
      const sortOrder = action.position === 'bottom'
        ? (col.length ? col[col.length - 1].sortOrder + 1000 : 1000)
        : (col.length ? col[0].sortOrder - 1000 : 1000);
      const issue: Issue = { ...action.issue, number: data.nextNumber, sortOrder, createdAt: action.now, updatedAt: action.now };
      return {
        ...data,
        nextNumber: data.nextNumber + 1,
        issues: { ...data.issues, [issue.id]: issue },
        activity: withActivity(data, [{ id: `act_${issue.id}_c`, issueId: issue.id, actorId: actor, at: action.now, kind: 'created' }]),
      };
    }
    case 'issue/update': {
      const issues = { ...data.issues };
      let activity = data.activity;
      let changed = false;
      for (const id of action.ids) {
        const cur = issues[id];
        if (!cur) continue;
        const keys = (Object.keys(action.patch) as (keyof IssuePatch)[]).filter((k) => !same(cur[k], action.patch[k]));
        if (!keys.length) continue;
        let sortOrder = cur.sortOrder;
        if (action.patch.status && action.patch.status !== cur.status) {
          const col = column(data, action.patch.status, id);
          sortOrder = col.length ? col[col.length - 1].sortOrder + 1000 : 1000;
        }
        issues[id] = { ...cur, ...action.patch, sortOrder, updatedAt: action.now };
        for (const k of keys) {
          if (!TRACKED.includes(k as ActivityField)) continue;
          activity = mergeActivity(activity, {
            id: `act_${id}_${k}_${action.now}`, issueId: id, actorId: actor, at: action.now, kind: 'field',
            field: k as ActivityField, from: str(cur[k]), to: str(action.patch[k]),
          });
        }
        changed = true;
      }
      if (!changed) return data;
      if (activity.length > ACTIVITY_LIMIT) activity = activity.slice(activity.length - ACTIVITY_LIMIT);
      return { ...data, issues, activity };
    }
    case 'issue/toggleLabel': {
      const targets = action.ids.map((id) => data.issues[id]).filter(Boolean);
      if (!targets.length) return data;
      const allHave = targets.every((i) => i.labelIds.includes(action.labelId));
      const ids = targets.map((t) => t.id);
      const patchFor = (i: Issue) => (allHave ? i.labelIds.filter((l) => l !== action.labelId) : i.labelIds.includes(action.labelId) ? i.labelIds : [...i.labelIds, action.labelId]);
      let next = data;
      for (const t of targets) next = reduce(next, { type: 'issue/update', ids: [t.id], patch: { labelIds: patchFor(t) }, now: action.now });
      void ids;
      return next;
    }
    case 'issue/move': {
      const cur = data.issues[action.id];
      if (!cur) return data;
      const col = column(data, action.status, action.id);
      const idx = action.beforeId ? col.findIndex((i) => i.id === action.beforeId) : -1;
      let sortOrder: number;
      if (idx === -1) sortOrder = col.length ? col[col.length - 1].sortOrder + 1000 : 1000;
      else if (idx === 0) sortOrder = col[0].sortOrder - 1000;
      else sortOrder = (col[idx - 1].sortOrder + col[idx].sortOrder) / 2;
      if (cur.status === action.status && cur.sortOrder === sortOrder) return data;
      const activity = cur.status === action.status ? data.activity : withActivity(data, [{
        id: `act_${cur.id}_status_${action.now}`, issueId: cur.id, actorId: actor, at: action.now, kind: 'field', field: 'status', from: cur.status, to: action.status,
      }]);
      return { ...data, activity, issues: { ...data.issues, [cur.id]: { ...cur, status: action.status, sortOrder, updatedAt: action.now } } };
    }
    case 'issue/delete': {
      const issues = { ...data.issues };
      let changed = false;
      for (const id of action.ids) if (issues[id]) { delete issues[id]; changed = true; }
      if (!changed) return data;
      const gone = new Set(action.ids);
      const comments = Object.fromEntries(Object.entries(data.comments).filter(([, c]) => !gone.has(c.issueId)));
      return { ...data, issues, comments, activity: data.activity.filter((a) => !gone.has(a.issueId)) };
    }
    case 'comment/add': {
      if (!data.issues[action.comment.issueId] || !action.comment.body.trim()) return data;
      const issue = data.issues[action.comment.issueId];
      return {
        ...data,
        comments: { ...data.comments, [action.comment.id]: action.comment },
        issues: { ...data.issues, [issue.id]: { ...issue, updatedAt: action.comment.createdAt } },
      };
    }
    case 'comment/edit': {
      const c = data.comments[action.id];
      if (!c || c.body === action.body || !action.body.trim()) return data;
      return { ...data, comments: { ...data.comments, [c.id]: { ...c, body: action.body, editedAt: action.now } } };
    }
    case 'comment/delete': {
      if (!data.comments[action.id]) return data;
      const comments = { ...data.comments };
      delete comments[action.id];
      return { ...data, comments };
    }
    case 'workspace/replace':
      return action.data;
  }
}
