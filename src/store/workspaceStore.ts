import { useSyncExternalStore } from 'react';
import type { WorkspaceData } from '../domain/types';
import { commit, initHistory, redo as redoH, undo as undoH, type History } from './history';
import { reduce, type Action } from './reducer';
import { load, parseExternal, safeStorage, save, STORAGE_KEY, type KV } from './persistence';

export type SyncStatus = 'saving' | 'saved' | 'memory-only';

export interface Flag {
  id: number;
  title: string;
  body?: string;
  tone?: 'info' | 'error' | 'success' | 'warning';
  action?: { label: string; run: () => void };
}

interface Snapshot { history: History; ready: boolean; sync: SyncStatus; savedAt: number | null; flags: Flag[] }
type Listener = () => void;

/**
 * Single source of truth for persisted workspace data, exposed to React via
 * useSyncExternalStore (tearing-safe, no provider re-render cascades).
 */
export function createWorkspaceStore(kv: KV | null = typeof window !== 'undefined' ? safeStorage() : null) {
  const listeners = new Set<Listener>();
  const initial = load(kv);
  let snap: Snapshot = {
    history: initHistory(initial.data),
    ready: false,
    sync: kv ? 'saved' : 'memory-only',
    savedAt: initial.kind === 'restored' ? initial.savedAt : null,
    flags: [],
  };
  let seq = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const emit = () => listeners.forEach((l) => l());
  const set = (patch: Partial<Snapshot>) => { snap = { ...snap, ...patch }; emit(); };

  function flag(title: string, opts: Omit<Flag, 'id' | 'title'> = {}, ttl = 5000) {
    const f: Flag = { id: ++seq, title, ...opts };
    set({ flags: [...snap.flags.slice(-2), f] });
    if (ttl > 0) setTimeout(() => dismiss(f.id), ttl);
    return f.id;
  }
  function dismiss(id: number) { if (snap.flags.some((f) => f.id === id)) set({ flags: snap.flags.filter((f) => f.id !== id) }); }

  function scheduleSave() {
    if (!kv) return;
    clearTimeout(saveTimer);
    if (snap.sync !== 'saving') set({ sync: 'saving' });
    saveTimer = setTimeout(flush, 300);
  }
  function flush() {
    clearTimeout(saveTimer);
    const res = save(kv, snap.history.present);
    if (res.ok) set({ sync: 'saved', savedAt: res.savedAt });
    else {
      set({ sync: 'memory-only' });
      flag(res.error === 'quota' ? 'Browser storage is full' : 'Couldn’t save changes', {
        body: 'Your changes are kept in this tab only until storage is available again.', tone: 'error',
      }, 9000);
    }
  }
  function setHistory(history: History) {
    if (history === snap.history) return;
    set({ history });
    scheduleSave();
  }

  const api = {
    subscribe(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; },
    get: () => snap,
    data: () => snap.history.present,
    /** Apply an action as one undoable step. Returns false for no-ops. */
    dispatch(action: Action, label: string, coalesceKey?: string) {
      const next = reduce(snap.history.present, action);
      if (next === snap.history.present) return false;
      setHistory(commit(snap.history, next, label, Date.now(), coalesceKey));
      return true;
    },
    undo() {
      const { history, label } = undoH(snap.history);
      if (!label) { flag('Nothing to undo', {}, 2000); return; }
      setHistory(history);
      flag(`Undone: ${label}`, { action: { label: 'Redo', run: api.redo } }, 3500);
    },
    redo() {
      const { history, label } = redoH(snap.history);
      if (!label) { flag('Nothing to redo', {}, 2000); return; }
      setHistory(history);
      flag(`Redone: ${label}`, {}, 3000);
    },
    flag,
    dismiss,
    flush,
    markReady() { if (!snap.ready) set({ ready: true }); },
    adoptExternal(raw: string | null) {
      const data = parseExternal(raw);
      if (data) set({ history: { ...snap.history, present: data, future: [] }, sync: 'saved', savedAt: Date.now() });
    },
    resetDemo(seed: WorkspaceData) { setHistory(commit(snap.history, seed, 'Reset demo data', Date.now())); },
  };

  if (initial.kind === 'recovered') setTimeout(() => flag('We restored the demo workspace', { body: initial.reason, tone: 'warning' }, 10000), 0);
  if (initial.kind === 'migrated') setTimeout(() => flag(initial.refreshed ? 'New demo project loaded' : 'Workspace upgraded', { body: initial.refreshed ? 'The sample data has changed since your last visit. Your old workspace was backed up.' : `Your saved data was migrated from schema v${initial.from}.`, tone: 'success' }), 0);

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => { if (e.key === STORAGE_KEY) api.adoptExternal(e.newValue); });
    window.addEventListener('beforeunload', () => { if (snap.sync === 'saving') flush(); });
    window.addEventListener('offline', () => flag('You’re offline', { body: 'Keep working — changes are saved in this browser.', tone: 'warning' }, 5000));
  }
  return api;
}

export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>;
export const store = createWorkspaceStore();

export function useWorkspace<T>(selector: (s: Snapshot) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}
export const useData = () => useWorkspace((s) => s.history.present);
