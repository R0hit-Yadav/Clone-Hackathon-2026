import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { STATUSES } from './domain/constants';
import { createSeed } from './domain/seed';
import type { StatusId, ViewMode } from './domain/types';
import { useHotkeys } from './hooks/useHotkeys';
import { useRoute } from './hooks/useRoute';
import { activeFilterCount, filterIssues, flatten, groupByStatus, sortIssues } from './store/selectors';
import { store, useData, useWorkspace } from './store/workspaceStore';
import { initialUI, PREFS_KEY, uiReducer, UIContext, type PickerField, type UIContextValue } from './ui';
import { BoardView } from './components/BoardView';
import { FieldPicker } from './components/FieldPicker';
import { Icon, PriorityIcon, TypeIcon } from './components/icons';
import { IssueView } from './components/IssueView';
import { ListView } from './components/ListView';
import { CommandPalette, ConfirmDelete, CreateIssueDialog, Flags, ShortcutsHelp, type Command } from './components/overlays';
import { FilterBar, ProjectHeader, Sidebar, TopNav } from './components/Shell';
import { EmptyState, ViewSkeleton } from './components/states';
import { SummaryView } from './components/SummaryView';

/** Simulated first-load latency so the skeleton state is visible in the demo. */
const DEMO_HYDRATION_MS = 500;

export default function App() {
  const data = useData();
  const ready = useWorkspace((s) => s.ready);
  const { route, navigate } = useRoute();
  const [ui, dispatchUI] = useReducer(uiReducer, undefined, initialUI);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'light');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const t = setTimeout(() => store.markReady(), DEMO_HYDRATION_MS); return () => clearTimeout(t); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('tracklane:theme', theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ sort: ui.sort, sidebarCollapsed: ui.sidebarCollapsed })); } catch { /* ignore */ }
  }, [ui.sort, ui.sidebarCollapsed]);

  const filters = useMemo(() => ({ ...ui.filters, epicId: route.epic }), [ui.filters, route.epic]);
  const visible = useMemo(() => filterIssues(data, filters), [data, filters]);
  const groups = useMemo(() => groupByStatus(visible), [visible]);
  const sorted = useMemo(() => sortIssues(visible, ui.sort, data), [visible, ui.sort, data]);
  const order = useMemo(() => (route.view === 'list' ? sorted.map((i) => i.id) : flatten(groups)), [route.view, sorted, groups]);

  const openIssueId = useMemo(() => {
    if (!route.issue) return null;
    const n = Number(route.issue.split('-').pop());
    return Object.values(data.issues).find((i) => i.number === n)?.id ?? `missing:${route.issue}`;
  }, [route.issue, data]);

  useEffect(() => {
    const vis = new Set(order);
    if (ui.selected.some((id) => !vis.has(id))) dispatchUI({ type: 'select/set', ids: ui.selected.filter((id) => vis.has(id)) });
    if (ui.focusedId && !vis.has(ui.focusedId)) dispatchUI({ type: 'focus', id: null });
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps

  // Page title reflects context (useful for history and screen readers).
  useEffect(() => {
    const i = openIssueId ? data.issues[openIssueId] : null;
    document.title = i ? `[${data.projectKey}-${i.number}] ${i.title} · Tracklane` : `${route.view[0].toUpperCase()}${route.view.slice(1)} · ${data.projectName} · Tracklane`;
  }, [openIssueId, route.view, data]);

  const openIssue = useCallback((id: string | null) => {
    if (!id) { navigate({ issue: null }); return; }
    const d = store.data();
    const i = d.issues[id];
    if (i) { dispatchUI({ type: 'focus', id }); navigate({ issue: `${d.projectKey}-${i.number}` }, !!new URLSearchParams(location.hash.split('?')[1]).get('issue')); }
  }, [navigate]);

  const targetIds = useCallback(() => {
    if (openIssueId && !openIssueId.startsWith('missing:')) return [openIssueId];
    if (ui.selected.length) return ui.selected;
    return ui.focusedId ? [ui.focusedId] : [];
  }, [ui.selected, ui.focusedId, openIssueId]);

  const openPicker = useCallback((field: PickerField, ids?: string[], anchorEl?: HTMLElement | null) => {
    const t = ids ?? targetIds();
    if (!t.length) { store.flag('Select an issue first', { body: 'Hover an issue or move with J / K, then try again.' }, 3500); return; }
    const r = anchorEl?.getBoundingClientRect();
    dispatchUI({ type: 'overlay', overlay: { kind: 'picker', field, ids: t, anchor: r ? { x: r.left, y: r.bottom + 4 } : undefined } });
  }, [targetIds]);

  const deleteNow = useCallback((ids: string[]) => {
    const d = store.data();
    const label = ids.length === 1 ? `${d.projectKey}-${d.issues[ids[0]]?.number}` : `${ids.length} issues`;
    if (store.dispatch({ type: 'issue/delete', ids }, `Delete ${label}`)) {
      dispatchUI({ type: 'select/set', ids: [] });
      if (openIssueId && ids.includes(openIssueId)) navigate({ issue: null }, true);
      store.flag(`${label} deleted`, { action: { label: 'Undo', run: store.undo } }, 6000);
    }
  }, [openIssueId, navigate]);
  const requestDelete = useCallback((ids: string[]) => { if (ids.length) dispatchUI({ type: 'overlay', overlay: { kind: 'confirm-delete', ids } }); }, []);

  const ctx: UIContextValue = useMemo(() => ({ ui, dispatchUI, targetIds, openIssue, openPicker, requestDelete }), [ui, targetIds, openIssue, openPicker, requestDelete]);

  const setView = (view: ViewMode) => navigate({ view, issue: null });
  const moveFocus = (delta: number) => {
    if (!order.length) return;
    const cur = openIssueId ?? ui.focusedId;
    const idx = cur ? order.indexOf(cur) : -1;
    const next = order[Math.max(0, Math.min(order.length - 1, idx === -1 ? (delta > 0 ? 0 : order.length - 1) : idx + delta))];
    dispatchUI({ type: 'focus', id: next });
    if (openIssueId) openIssue(next);
  };
  const shiftStatus = (dir: 1 | -1) => {
    const ids = targetIds();
    const cur = ids.length ? store.data().issues[ids[0]] : null;
    if (!cur) return;
    const next = STATUSES[STATUSES.findIndex((s) => s.id === cur.status) + dir];
    if (next) store.dispatch({ type: 'issue/update', ids, patch: { status: next.id as StatusId }, now: Date.now() }, `Status → ${next.name}`);
  };
  const assignToMe = () => {
    const ids = targetIds();
    if (!ids.length) return;
    if (store.dispatch({ type: 'issue/update', ids, patch: { assigneeId: store.data().currentUserId }, now: Date.now() }, 'Assign to me')) store.flag('Assigned to you', { tone: 'success' }, 2500);
  };
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const resetDemo = () => { store.resetDemo(createSeed()); store.flag('Demo data restored', { action: { label: 'Undo', run: store.undo } }); };

  const noOverlay = () => ui.overlay === null;
  const listOrBoard = () => noOverlay() && route.view !== 'summary';

  useHotkeys([
    { combo: 'mod+k', allowInInput: true, run: () => dispatchUI({ type: 'overlay', overlay: ui.overlay?.kind === 'palette' ? null : { kind: 'palette' } }) },
    { combo: '.', when: noOverlay, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'palette' } }) },
    { combo: 'mod+z', when: noOverlay, run: () => store.undo() },
    { combo: 'mod+shift+z', when: noOverlay, run: () => store.redo() },
    { combo: 'mod+y', when: noOverlay, run: () => store.redo() },
    { combo: 'c', when: noOverlay, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } }) },
    { combo: '/', when: () => noOverlay() && !openIssueId, run: () => { if (route.view === 'summary') { setView('list'); setTimeout(() => searchRef.current?.focus(), 0); } else searchRef.current?.focus(); } },
    { combo: '?', when: noOverlay, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'help' } }) },
    { combo: '[', when: noOverlay, run: () => dispatchUI({ type: 'sidebar', collapsed: !ui.sidebarCollapsed }) },
    { combo: 'g s', when: noOverlay, run: () => setView('summary') },
    { combo: 'g b', when: noOverlay, run: () => setView('board') },
    { combo: 'g l', when: noOverlay, run: () => setView('list') },
    { combo: 'j', when: listOrBoard, run: () => moveFocus(1) },
    { combo: 'k', when: listOrBoard, run: () => moveFocus(-1) },
    { combo: 'arrowdown', when: () => listOrBoard() && !openIssueId, run: () => moveFocus(1) },
    { combo: 'arrowup', when: () => listOrBoard() && !openIssueId, run: () => moveFocus(-1) },
    { combo: 'enter', when: () => noOverlay() && !openIssueId && !!ui.focusedId, run: () => openIssue(ui.focusedId) },
    { combo: 'o', when: () => noOverlay() && !openIssueId && !!ui.focusedId, run: () => openIssue(ui.focusedId) },
    { combo: 'x', when: () => noOverlay() && !openIssueId && !!ui.focusedId, run: () => dispatchUI({ type: 'select/toggle', id: ui.focusedId! }) },
    { combo: 'mod+a', when: () => listOrBoard() && !openIssueId, run: () => dispatchUI({ type: 'select/set', ids: order }) },
    { combo: 'i', when: noOverlay, run: assignToMe },
    { combo: 'a', when: noOverlay, run: () => openPicker('assignee') },
    { combo: 's', when: noOverlay, run: () => openPicker('status') },
    { combo: 'p', when: noOverlay, run: () => openPicker('priority') },
    { combo: 'l', when: noOverlay, run: () => openPicker('labels') },
    { combo: 'e', when: noOverlay, run: () => openPicker('epic') },
    { combo: 'shift+arrowright', when: noOverlay, run: () => shiftStatus(1) },
    { combo: 'shift+arrowleft', when: noOverlay, run: () => shiftStatus(-1) },
    { combo: 'mod+backspace', when: noOverlay, run: () => requestDelete(targetIds()) },
    { combo: 'delete', when: noOverlay, run: () => requestDelete(targetIds()) },
    { combo: 'escape', when: () => noOverlay() && !openIssueId, run: () => {
      if (ui.selected.length) dispatchUI({ type: 'select/set', ids: [] });
      else if (ui.mobileNav) dispatchUI({ type: 'mobileNav', open: false });
    } },
  ]);

  const commands: Command[] = useMemo(() => [
    { id: 'create', label: 'Create issue', group: 'Actions', shortcut: 'c', icon: <Icon.Plus />, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } }) },
    { id: 'mine', label: 'Assign to me', group: 'Actions', shortcut: 'i', icon: <Icon.User />, run: assignToMe },
    { id: 'status', label: 'Transition status…', group: 'Actions', shortcut: 's', icon: <Icon.ChevronRight />, run: () => openPicker('status') },
    { id: 'priority', label: 'Change priority…', group: 'Actions', shortcut: 'p', icon: <PriorityIcon priority={2} />, run: () => openPicker('priority') },
    { id: 'labels', label: 'Edit labels…', group: 'Actions', shortcut: 'l', icon: <Icon.Tag />, run: () => openPicker('labels') },
    { id: 'epic', label: 'Move to epic…', group: 'Actions', shortcut: 'e', icon: <Icon.Bolt />, run: () => openPicker('epic') },
    { id: 'type', label: 'Change issue type…', group: 'Actions', icon: <TypeIcon type="story" />, run: () => openPicker('type') },
    { id: 'delete', label: 'Delete issue', group: 'Actions', shortcut: 'mod+backspace', icon: <Icon.Trash />, run: () => requestDelete(targetIds()) },
    { id: 'summary', label: 'Go to summary', group: 'Navigation', shortcut: 'g s', icon: <Icon.Summary />, run: () => setView('summary') },
    { id: 'board', label: 'Go to board', group: 'Navigation', shortcut: 'g b', icon: <Icon.Board />, run: () => setView('board') },
    { id: 'list', label: 'Go to list', group: 'Navigation', shortcut: 'g l', icon: <Icon.List />, run: () => setView('list') },
    ...store.data().epics.map((e) => ({ id: `epic:${e.id}`, label: `Open epic: ${e.name}`, group: 'Navigation', icon: <span className="epic-swatch" style={{ background: e.color }} />, run: () => navigate({ epic: e.id, issue: null, view: route.view === 'summary' ? 'board' : route.view }) })),
    { id: 'sidebar', label: ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar', group: 'View', shortcut: '[', icon: <Icon.Sidebar />, run: () => dispatchUI({ type: 'sidebar', collapsed: !ui.sidebarCollapsed }) },
    { id: 'theme', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', group: 'View', icon: theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />, run: toggleTheme },
    { id: 'clear', label: 'Clear filters', group: 'View', icon: <Icon.Filter />, run: () => dispatchUI({ type: 'filters/clear' }) },
    { id: 'undo', label: 'Undo', group: 'Workspace', shortcut: 'mod+z', icon: <Icon.Undo />, run: store.undo },
    { id: 'redo', label: 'Redo', group: 'Workspace', shortcut: 'mod+shift+z', icon: <Icon.Redo />, run: store.redo },
    { id: 'help', label: 'Keyboard shortcuts', group: 'Workspace', shortcut: '?', icon: <Icon.Keyboard />, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'help' } }) },
    { id: 'reset', label: 'Reset demo data', group: 'Workspace', icon: <Icon.Reset />, keywords: 'seed restore', run: resetDemo },
  ], [theme, ui.sidebarCollapsed, route.view, openPicker, requestDelete, targetIds, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  const epic = data.epics.find((e) => e.id === route.epic) ?? null;
  const hasFilters = activeFilterCount(ui.filters) > 0 || !!ui.filters.query;
  const closeOverlay = () => dispatchUI({ type: 'overlay', overlay: null });
  const pos = openIssueId ? order.indexOf(openIssueId) : -1;

  let content: React.ReactNode;
  if (!ready) content = <ViewSkeleton view={route.view} />;
  else if (route.view === 'summary') content = <SummaryView data={data} onOpen={openIssue} />;
  else if (Object.keys(data.issues).length === 0) content = (
    <EmptyState kind="board" title="Plan your first piece of work" body="Create an issue to get started. Everything you add is saved in this browser."
      action={<><button className="btn btn--primary" onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })}>Create issue</button><button className="btn btn--subtle" onClick={resetDemo}>Load demo data</button></>} />
  );
  else if (visible.length === 0 && (hasFilters || epic)) content = (
    <EmptyState kind="search" title="No issues match your search" body={hasFilters ? 'Try different keywords or remove some filters.' : 'This epic has no issues yet.'}
      action={hasFilters ? <button className="btn btn--subtle" onClick={() => dispatchUI({ type: 'filters/clear' })}>Clear filters</button>
        : <button className="btn btn--primary" onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })}>Create issue</button>} />
  );
  else content = route.view === 'board' ? <BoardView groups={groups} data={data} epicId={route.epic} /> : <ListView issues={sorted} data={data} sort={ui.sort} epicId={route.epic} />;

  return (
    <UIContext.Provider value={ctx}>
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="app">
        <TopNav onCreate={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })} onPalette={() => dispatchUI({ type: 'overlay', overlay: { kind: 'palette' } })}
          onHelp={() => dispatchUI({ type: 'overlay', overlay: { kind: 'help' } })} onTheme={toggleTheme} theme={theme}
          onMenu={() => dispatchUI({ type: 'mobileNav', open: true })} onReset={resetDemo} />
        <div className={`app__body ${ui.sidebarCollapsed ? 'is-collapsed' : ''}`}>
          <Sidebar view={route.view} epicId={route.epic} collapsed={ui.sidebarCollapsed} mobileOpen={ui.mobileNav}
            onNavigate={(view, e) => { navigate({ view, epic: e, issue: null }); dispatchUI({ type: 'mobileNav', open: false }); }}
            onToggle={() => dispatchUI({ type: 'sidebar', collapsed: !ui.sidebarCollapsed })}
            onCloseMobile={() => dispatchUI({ type: 'mobileNav', open: false })} />
          <main className="main" id="main">
            <ProjectHeader view={route.view} epicName={epic?.name ?? null} onView={setView} onClearEpic={() => navigate({ epic: null })} />
            {route.view !== 'summary' && <FilterBar ref={searchRef} view={route.view} count={visible.length} />}
            <div className={`content content--${route.view}`} key={route.view}>{content}</div>
            {ui.selected.length > 0 && (
              <div className="bulkbar" role="toolbar" aria-label="Bulk actions">
                <span className="bulkbar__count">{ui.selected.length} selected</span>
                <button className="btn btn--on-dark" onClick={() => openPicker('status')}>Transition</button>
                <button className="btn btn--on-dark" onClick={() => openPicker('assignee')}>Assign</button>
                <button className="btn btn--on-dark hide-xs" onClick={() => openPicker('priority')}>Priority</button>
                <button className="btn btn--on-dark hide-xs" onClick={() => openPicker('labels')}>Labels</button>
                <button className="btn btn--on-dark" onClick={() => requestDelete(ui.selected)}>Delete</button>
                <button className="icon-btn icon-btn--on-dark" onClick={() => dispatchUI({ type: 'select/set', ids: [] })} aria-label="Clear selection"><Icon.Close /></button>
              </div>
            )}
          </main>
        </div>
      </div>

      {openIssueId && (
        <IssueView key="issue" id={openIssueId} onClose={() => navigate({ issue: null })} onNavigate={openIssue}
          neighbours={{ prev: pos > 0 ? order[pos - 1] : null, next: pos >= 0 && pos < order.length - 1 ? order[pos + 1] : null, pos: pos + 1, total: order.length }} />
      )}
      {ui.overlay?.kind === 'palette' && <CommandPalette commands={commands} onOpenIssue={openIssue} onClose={closeOverlay} />}
      {ui.overlay?.kind === 'help' && <ShortcutsHelp onClose={closeOverlay} />}
      {ui.overlay?.kind === 'create' && <CreateIssueDialog initialStatus={ui.overlay.status} epicId={route.epic} onClose={closeOverlay} onCreated={(id) => { closeOverlay(); openIssue(id); }} />}
      {ui.overlay?.kind === 'picker' && <FieldPicker field={ui.overlay.field} ids={ui.overlay.ids} anchor={ui.overlay.anchor} onClose={closeOverlay} />}
      {ui.overlay?.kind === 'confirm-delete' && <ConfirmDelete ids={ui.overlay.ids} onConfirm={() => deleteNow((ui.overlay as { ids: string[] }).ids)} onClose={closeOverlay} />}
      <Flags />
    </UIContext.Provider>
  );
}
