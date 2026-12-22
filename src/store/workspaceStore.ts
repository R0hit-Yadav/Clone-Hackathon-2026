import { useSyncExternalStore } from 'react';
import type { WorkspaceData } from '../domain/types';
import { commit, initHistory, redo as redoH, undo as undoH, type History } from './history';
import { reduce, type Action } from './reducer';
import { load, parseExternal, safeStorage, save, STORAGE_KEY, type KV } from './persistence';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'memory-only';

export interface Toast { id: number; message: string; tone?: 'info' | 'error' | 'success'; action?: { label: string; run: () => void } }

interface Snapshot {
  history: History;
  ready: boolean;
  sync: SyncStatus;
  savedAt: number | null;
  toasts: Toast[];
}

type Listener = () => void;

/**
 * Single source of truth for persisted workspace data.
 * Exposed to React through useSyncExternalStore (tearing-safe, no context churn).
 */
export function createWorkspaceStore(kv: KV | null = typeof window !== 'undefined' ? safeStorage() : null) {
  const listeners = new Set<Listener>();
  const initial = load(kv);
  let snap: Snapshot = {
    history: initHistory(initial.data),
    ready: false,
    sync: kv ? 'saved' : 'memory-only',
    savedAt: initial.kind === 'restored' ? initial.savedAt : null,
    toasts: [],
  };
  let toastSeq = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  const emit = () => listeners.forEach((l) => l());
  const set = (patch: Partial<Snapshot>) => { snap = { ...snap, ...patch }; emit(); };

  function toast(message: string, opts: Omit<Toast, 'id' | 'message'> = {}, ttl = 5000) {
    const t: Toast = { id: ++toastSeq, message, ...opts };
    set({ toasts: [...snap.toasts.slice(-3), t] });
    if (ttl > 0) setTimeout(() => dismiss(t.id), ttl);
    return t.id;
  }
  function dismiss(id: number) { if (snap.toasts.some((t) => t.id === id)) set({ toasts: snap.toasts.filter((t) => t.id !== id) }); }

  function scheduleSave() {
    if (!kv) return;
    clearTimeout(saveTimer);
    set({ sync: 'saving' });
    saveTimer = setTimeout(flush, 250);
  }
  function flush() {
    clearTimeout(saveTimer);
    const res = save(kv, snap.history.present);
    if (res.ok) set({ sync: 'saved', savedAt: res.savedAt });
    else {
      set({ sync: 'memory-only' });
      toast(res.error === 'quota' ? 'Storage is full — changes are kept in memory for this tab only.' : 'Could not save to this browser.', { tone: 'error' }, 8000);
    }
  }

  function setPresent(next: WorkspaceData, history: History) {
    if (next === snap.history.present && history === snap.history) return;
    set({ history });
    scheduleSave();
  }

  const api = {
    subscribe(l: Listener) { listeners.add(l); return () => listeners.delete(l); },
    get: () => snap,
    data: () => snap.history.present,

    /** Apply an action and record it as one undoable step. */
    dispatch(action: Action, label: string, coalesceKey?: string) {
      const next = reduce(snap.history.present, action);
      if (next === snap.history.present) return false;
      setPresent(next, commit(snap.history, next, label, Date.now(), coalesceKey));
      return true;
    },
    undo() {
      const { history, label } = undoH(snap.history);
      if (!label) { toast('Nothing to undo'); return; }
      setPresent(history.present, history);
      toast(`Undid: ${label}`, { action: { label: 'Redo', run: api.redo } }, 3500);
    },
    redo() {
      const { history, label } = redoH(snap.history);
      if (!label) { toast('Nothing to redo'); return; }
      setPresent(history.present, history);
      toast(`Redid: ${label}`, {}, 3500);
    },
    canUndo: () => snap.history.past.length > 0,
    canRedo: () => snap.history.future.length > 0,
    toast,
    dismiss,
    flush,
    markReady() { if (!snap.ready) set({ ready: true }); },

    /** Another tab saved — adopt its data without polluting our undo stack. */
    adoptExternal(raw: string | null) {
      const data = parseExternal(raw);
      if (!data) return;
      set({ history: { ...snap.history, present: data, future: [] }, sync: 'saved', savedAt: Date.now() });
    },
    resetDemo(seed: WorkspaceData) {
      setPresent(seed, commit(snap.history, seed, 'Reset demo workspace', Date.now()));
    },
  };

  if (initial.kind === 'recovered') setTimeout(() => toast(initial.reason, { tone: 'error' }, 9000), 0);
  if (initial.kind === 'migrated') setTimeout(() => toast(`Workspace upgraded from schema v${initial.from}.`, { tone: 'success' }), 0);

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => { if (e.key === STORAGE_KEY) api.adoptExternal(e.newValue); });
    window.addEventListener('beforeunload', () => { if (snap.sync === 'saving') flush(); });
    window.addEventListener('offline', () => toast('You are offline — edits keep saving locally.', {}, 4000));
  }
  return api;
}

export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>;

export const store = createWorkspaceStore();

export function useWorkspace<T>(selector: (s: Snapshot) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}
export const useData = () => useWorkspace((s) => s.history.present);
