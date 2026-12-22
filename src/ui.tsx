import { createContext, useContext } from 'react';
import type { Filters, Sort, StatusId } from './domain/types';
import { EMPTY_FILTERS } from './domain/types';

export type PickerField = 'status' | 'priority' | 'assignee' | 'labels' | 'epic' | 'type' | 'points';

export type Overlay =
  | null
  | { kind: 'palette' }
  | { kind: 'help' }
  | { kind: 'create'; status?: StatusId }
  | { kind: 'picker'; field: PickerField; ids: string[]; anchor?: { x: number; y: number } }
  | { kind: 'confirm-delete'; ids: string[] };

export interface UIState {
  filters: Filters;
  sort: Sort;
  selected: string[];
  focusedId: string | null;
  overlay: Overlay;
  sidebarCollapsed: boolean;
  mobileNav: boolean;
}

export const PREFS_KEY = 'tracklane:prefs';

export function initialUI(): UIState {
  let prefs: Partial<Pick<UIState, 'sort' | 'sidebarCollapsed'>> = {};
  try { prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}'); } catch { /* ignore */ }
  return {
    filters: EMPTY_FILTERS,
    sort: prefs.sort && typeof prefs.sort === 'object' ? prefs.sort : { key: 'key', dir: 'desc' },
    selected: [],
    focusedId: null,
    overlay: null,
    sidebarCollapsed: prefs.sidebarCollapsed ?? false,
    mobileNav: false,
  };
}

export type UIAction =
  | { type: 'filters'; patch: Partial<Filters> }
  | { type: 'filters/clear' }
  | { type: 'sort'; sort: Sort }
  | { type: 'select/toggle'; id: string }
  | { type: 'select/set'; ids: string[] }
  | { type: 'focus'; id: string | null }
  | { type: 'overlay'; overlay: Overlay }
  | { type: 'sidebar'; collapsed: boolean }
  | { type: 'mobileNav'; open: boolean };

export function uiReducer(s: UIState, a: UIAction): UIState {
  switch (a.type) {
    case 'filters': return { ...s, filters: { ...s.filters, ...a.patch } };
    case 'filters/clear': return { ...s, filters: { ...EMPTY_FILTERS, epicId: s.filters.epicId } };
    case 'sort': return { ...s, sort: a.sort };
    case 'select/toggle': return { ...s, selected: s.selected.includes(a.id) ? s.selected.filter((x) => x !== a.id) : [...s.selected, a.id] };
    case 'select/set': return { ...s, selected: a.ids };
    case 'focus': return s.focusedId === a.id ? s : { ...s, focusedId: a.id };
    case 'overlay': return { ...s, overlay: a.overlay };
    case 'sidebar': return { ...s, sidebarCollapsed: a.collapsed };
    case 'mobileNav': return { ...s, mobileNav: a.open };
  }
}

export interface UIContextValue {
  ui: UIState;
  dispatchUI: (a: UIAction) => void;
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
