import { createContext, useContext } from 'react';
import type { Filters, SortKey, StatusId } from './domain/types';
import { EMPTY_FILTERS } from './domain/types';

export type PickerField = 'status' | 'priority' | 'assignee' | 'labels' | 'project';

export type Overlay =
  | null
  | { kind: 'palette' }
  | { kind: 'help' }
  | { kind: 'create'; status?: StatusId }
  | { kind: 'picker'; field: PickerField; ids: string[]; anchor?: { x: number; y: number } }
  | { kind: 'confirm-delete'; ids: string[] };

export interface UIState {
  filters: Filters;
  sort: SortKey;
  selected: string[];
  focusedId: string | null;
  overlay: Overlay;
  sidebarOpen: boolean;
  showEmptyGroups: boolean;
}

export const PREFS_KEY = 'tracklane:prefs';

export function initialUI(): UIState {
  let prefs: Partial<Pick<UIState, 'sort' | 'showEmptyGroups'>> = {};
  try { prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}'); } catch { /* ignore */ }
  return {
    filters: EMPTY_FILTERS,
    sort: prefs.sort ?? 'manual',
    selected: [],
    focusedId: null,
    overlay: null,
    sidebarOpen: false,
    showEmptyGroups: prefs.showEmptyGroups ?? true,
  };
}

export type UIAction =
  | { type: 'filters'; patch: Partial<Filters> }
  | { type: 'filters/clear' }
  | { type: 'sort'; sort: SortKey }
  | { type: 'select/toggle'; id: string }
  | { type: 'select/set'; ids: string[] }
  | { type: 'focus'; id: string | null }
  | { type: 'overlay'; overlay: Overlay }
  | { type: 'sidebar'; open: boolean }
  | { type: 'emptyGroups'; show: boolean };

export function uiReducer(s: UIState, a: UIAction): UIState {
  switch (a.type) {
    case 'filters': return { ...s, filters: { ...s.filters, ...a.patch } };
    case 'filters/clear': return { ...s, filters: { ...EMPTY_FILTERS, projectId: s.filters.projectId } };
    case 'sort': return { ...s, sort: a.sort };
    case 'select/toggle': return { ...s, selected: s.selected.includes(a.id) ? s.selected.filter((x) => x !== a.id) : [...s.selected, a.id] };
    case 'select/set': return { ...s, selected: a.ids };
    case 'focus': return s.focusedId === a.id ? s : { ...s, focusedId: a.id };
    case 'overlay': return { ...s, overlay: a.overlay };
    case 'sidebar': return { ...s, sidebarOpen: a.open };
    case 'emptyGroups': return { ...s, showEmptyGroups: a.show };
  }
}

export interface UIContextValue {
  ui: UIState;
  dispatchUI: (a: UIAction) => void;
  /** Ids an action should target: the selection, else the focused issue, else the open issue. */
  targetIds: () => string[];
  openIssue: (id: string | null) => void;
  openPicker: (field: PickerField, ids?: string[], anchorEl?: HTMLElement | null) => void;
  requestDelete: (ids: string[]) => void;
}

export const UIContext = createContext<UIContextValue | null>(null);
export function useUI() {
  const v = useContext(UIContext);
  if (!v) throw new Error('useUI outside provider');
  return v;
}
