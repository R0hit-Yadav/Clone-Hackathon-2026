import type { Issue, StatusId, WorkspaceData } from '../domain/types';

export type Action =
  | { type: 'issue/create'; issue: Omit<Issue, 'number' | 'sortOrder' | 'createdAt' | 'updatedAt'>; now: number }
  | { type: 'issue/update'; ids: string[]; patch: Partial<Omit<Issue, 'id' | 'number'>>; now: number }
  | { type: 'issue/toggleLabel'; ids: string[]; labelId: string; now: number }
  | { type: 'issue/move'; id: string; status: StatusId; beforeId: string | null; now: number }
  | { type: 'issue/delete'; ids: string[] }
  | { type: 'issue/restore'; issues: Issue[] }
  | { type: 'workspace/replace'; data: WorkspaceData };

/** Smallest/largest sortOrder in a column, used to append to the top or bottom. */
function columnOrders(data: WorkspaceData, status: StatusId, excludeId?: string): Issue[] {
  return Object.values(data.issues)
    .filter((i) => i.status === status && i.id !== excludeId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Pure reducer: never mutates `data`; untouched issues keep identity so
 * React memoisation and the undo history stay cheap (structural sharing).
 */
export function reduce(data: WorkspaceData, action: Action): WorkspaceData {
  switch (action.type) {
    case 'issue/create': {
      const col = columnOrders(data, action.issue.status);
      const top = col.length ? col[0].sortOrder - 1000 : 1000;
      const issue: Issue = {
        ...action.issue,
        number: data.nextNumber,
        sortOrder: top,
        createdAt: action.now,
        updatedAt: action.now,
      };
      return { ...data, nextNumber: data.nextNumber + 1, issues: { ...data.issues, [issue.id]: issue } };
    }
    case 'issue/update': {
      let changed = false;
      const issues = { ...data.issues };
      for (const id of action.ids) {
        const cur = issues[id];
        if (!cur) continue;
        const keys = Object.keys(action.patch) as (keyof typeof action.patch)[];
        if (keys.every((k) => JSON.stringify(cur[k]) === JSON.stringify(action.patch[k]))) continue;
        let sortOrder = cur.sortOrder;
        // Moving into a new column puts the issue on top of that column.
        if (action.patch.status && action.patch.status !== cur.status) {
          const col = columnOrders(data, action.patch.status, id);
          sortOrder = col.length ? col[0].sortOrder - 1000 : 1000;
        }
        issues[id] = { ...cur, ...action.patch, sortOrder, updatedAt: action.now };
        changed = true;
      }
      return changed ? { ...data, issues } : data;
    }
    case 'issue/toggleLabel': {
      const targets = action.ids.map((id) => data.issues[id]).filter(Boolean);
      if (!targets.length) return data;
      // Same semantics as most trackers: if every target has it, remove; otherwise add to all.
      const allHave = targets.every((i) => i.labelIds.includes(action.labelId));
      const issues = { ...data.issues };
      for (const t of targets) {
        const labelIds = allHave
          ? t.labelIds.filter((l) => l !== action.labelId)
          : t.labelIds.includes(action.labelId) ? t.labelIds : [...t.labelIds, action.labelId];
        issues[t.id] = { ...t, labelIds, updatedAt: action.now };
      }
      return { ...data, issues };
    }
    case 'issue/move': {
      const cur = data.issues[action.id];
      if (!cur) return data;
      const col = columnOrders(data, action.status, action.id);
      let sortOrder: number;
      const idx = action.beforeId ? col.findIndex((i) => i.id === action.beforeId) : -1;
      if (idx === -1) sortOrder = col.length ? col[col.length - 1].sortOrder + 1000 : 1000;
      else if (idx === 0) sortOrder = col[0].sortOrder - 1000;
      else sortOrder = (col[idx - 1].sortOrder + col[idx].sortOrder) / 2;
      if (cur.status === action.status && cur.sortOrder === sortOrder) return data;
      return {
        ...data,
        issues: { ...data.issues, [cur.id]: { ...cur, status: action.status, sortOrder, updatedAt: action.now } },
      };
    }
    case 'issue/delete': {
      const issues = { ...data.issues };
      let changed = false;
      for (const id of action.ids) if (issues[id]) { delete issues[id]; changed = true; }
      return changed ? { ...data, issues } : data;
    }
    case 'issue/restore': {
      const issues = { ...data.issues };
      for (const i of action.issues) issues[i.id] = i;
      return { ...data, issues };
    }
    case 'workspace/replace':
      return action.data;
  }
}
