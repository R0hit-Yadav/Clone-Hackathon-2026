import type { WorkspaceData } from '../domain/types';

export interface HistoryEntry { data: WorkspaceData; label: string; at: number; coalesceKey?: string }

export interface History {
  past: HistoryEntry[];
  present: WorkspaceData;
  future: HistoryEntry[];
  lastKey?: string;
  lastAt: number;
}

export const HISTORY_LIMIT = 100;
export const COALESCE_MS = 1000;

export function initHistory(data: WorkspaceData): History {
  return { past: [], present: data, future: [], lastAt: 0 };
}

/**
 * Record a new present. Consecutive edits sharing `coalesceKey` within
 * COALESCE_MS collapse into one undo step (e.g. typing a title).
 */
export function commit(h: History, next: WorkspaceData, label: string, now: number, coalesceKey?: string): History {
  if (next === h.present) return h;
  const coalesce = coalesceKey !== undefined && coalesceKey === h.lastKey && now - h.lastAt < COALESCE_MS && h.past.length > 0;
  const past = coalesce ? h.past : [...h.past, { data: h.present, label, at: now, coalesceKey }].slice(-HISTORY_LIMIT);
  return { past, present: next, future: [], lastKey: coalesceKey, lastAt: now };
}

export function undo(h: History): { history: History; label: string | null } {
  const prev = h.past[h.past.length - 1];
  if (!prev) return { history: h, label: null };
  return {
    history: {
      past: h.past.slice(0, -1),
      present: prev.data,
      future: [{ data: h.present, label: prev.label, at: prev.at }, ...h.future],
      lastAt: 0,
    },
    label: prev.label,
  };
}

export function redo(h: History): { history: History; label: string | null } {
  const next = h.future[0];
  if (!next) return { history: h, label: null };
  return {
    history: {
      past: [...h.past, { data: h.present, label: next.label, at: next.at }],
      present: next.data,
      future: h.future.slice(1),
      lastAt: 0,
    },
    label: next.label,
  };
}
