import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { STATUSES } from './domain/constants';
import { createSeed } from './domain/seed';
import type { StatusId, ViewMode } from './domain/types';
import { useHotkeys } from './hooks/useHotkeys';
import { useRoute } from './hooks/useRoute';
import { activeFilterCount, filterIssues, groupByStatus, visualOrder } from './store/selectors';
import { store, useData, useWorkspace } from './store/workspaceStore';
import { initialUI, PREFS_KEY, uiReducer, UIContext, type PickerField, type UIContextValue } from './ui';
import { Board } from './components/Board';
import { CommandPalette, type Command } from './components/CommandPalette';
import { ConfirmDelete } from './components/ConfirmDelete';
import { CreateIssueModal } from './components/CreateIssueModal';
import { FieldPicker } from './components/FieldPicker';
import { Icon, StatusIcon } from './components/icons';
import { IssueDetail } from './components/IssueDetail';
import { IssueList } from './components/IssueList';
import { ShortcutsHelp } from './components/ShortcutsHelp';
import { Sidebar } from './components/Sidebar';
import { EmptyState, ListSkeleton } from './components/states';
import { Toasts } from './components/Toasts';
import { Toolbar } from './components/Toolbar';
import { Kbd } from './components/Kbd';

/** Simulated first-load latency so the skeleton state is visible in the demo. */
const DEMO_HYDRATION_MS = 450;

export default function App() {
  const data = useData();
  const ready = useWorkspace((s) => s.ready);
  const { route, navigate } = useRoute();
  const [ui, dispatchUI] = useReducer(uiReducer, undefined, initialUI);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const t = setTimeout(() => store.markReady(), DEMO_HYDRATION_MS); return () => clearTimeout(t); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('tracklane:theme', theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ sort: ui.sort, showEmptyGroups: ui.showEmptyGroups })); } catch { /* ignore */ }
  }, [ui.sort, ui.showEmptyGroups]);

  // Project scope comes from the URL so it is shareable.
  const filters = useMemo(() => ({ ...ui.filters, projectId: route.project }), [ui.filters, route.project]);
  const visible = useMemo(() => filterIssues(data, filters), [data, filters]);
  const groups = useMemo(() => groupByStatus(visible, ui.sort, route.view === 'list' && !ui.showEmptyGroups), [visible, ui.sort, ui.showEmptyGroups, route.view]);
  const order = useMemo(() => visualOrder(groups), [groups]);

  const openIssueId = useMemo(() => {
    if (!route.issue) return null;
    const n = Number(route.issue.split('-').pop());
    return Object.values(data.issues).find((i) => i.number === n)?.id ?? `missing:${route.issue}`;
  }, [route.issue, data]);

  // Drop selections/focus that no longer exist (deleted, filtered out).
  useEffect(() => {
    const vis = new Set(order);
    if (ui.selected.some((id) => !vis.has(id))) dispatchUI({ type: 'select/set', ids: ui.selected.filter((id) => vis.has(id)) });
    if (ui.focusedId && !vis.has(ui.focusedId)) dispatchUI({ type: 'focus', id: order[0] ?? null });
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps

  const openIssue = useCallback((id: string | null) => {
    if (!id) { navigate({ issue: null }); return; }
    const i = store.data().issues[id];
    if (i) { dispatchUI({ type: 'focus', id }); navigate({ issue: `${store.data().teamKey}-${i.number}` }); }
  }, [navigate]);

  const targetIds = useCallback(() => {
    if (ui.selected.length) return ui.selected;
    if (openIssueId && !openIssueId.startsWith('missing:')) return [openIssueId];
    return ui.focusedId ? [ui.focusedId] : [];
  }, [ui.selected, ui.focusedId, openIssueId]);

  const openPicker = useCallback((field: PickerField, ids?: string[], anchorEl?: HTMLElement | null) => {
    const t = ids ?? targetIds();
    if (!t.length) { store.toast('Focus an issue first (J/K) or select some with X.'); return; }
    const r = anchorEl?.getBoundingClientRect();
    dispatchUI({ type: 'overlay', overlay: { kind: 'picker', field, ids: t, anchor: r ? { x: r.left, y: r.bottom + 6 } : undefined } });
  }, [targetIds]);

  const deleteNow = useCallback((ids: string[]) => {
    const d = store.data();
    const n = ids.length;
    const label = n === 1 ? `${d.teamKey}-${d.issues[ids[0]]?.number}` : `${n} issues`;
    if (store.dispatch({ type: 'issue/delete', ids }, `Delete ${label}`)) {
      dispatchUI({ type: 'select/set', ids: [] });
      if (openIssueId && ids.includes(openIssueId)) navigate({ issue: null }, true);
      store.toast(`Deleted ${label}`, { action: { label: 'Undo', run: store.undo } }, 6000);
    }
  }, [openIssueId, navigate]);
  const requestDelete = useCallback((ids: string[]) => { if (ids.length) dispatchUI({ type: 'overlay', overlay: { kind: 'confirm-delete', ids } }); }, []);

  const ctx: UIContextValue = useMemo(() => ({ ui, dispatchUI, targetIds, openIssue, openPicker, requestDelete }), [ui, targetIds, openIssue, openPicker, requestDelete]);

  const setView = (view: ViewMode) => navigate({ view });
  const moveFocus = (delta: number) => {
    if (!order.length) return;
    const idx = ui.focusedId ? order.indexOf(ui.focusedId) : -1;
    const next = order[Math.max(0, Math.min(order.length - 1, idx === -1 ? (delta > 0 ? 0 : order.length - 1) : idx + delta))];
    dispatchUI({ type: 'focus', id: next });
    if (openIssueId) openIssue(next);
  };
  const shiftStatus = (dir: 1 | -1) => {
    const ids = targetIds();
    if (!ids.length) return;
    const d = store.data();
    const cur = d.issues[ids[0]];
    const idx = STATUSES.findIndex((s) => s.id === cur.status);
    const next = STATUSES[idx + dir];
    if (!next) return;
    store.dispatch({ type: 'issue/update', ids, patch: { status: next.id as StatusId }, now: Date.now() }, `Status → ${next.name}`);
  };

  const overlayOpen = ui.overlay !== null;
  const noOverlay = () => !overlayOpen;

  useHotkeys([
    { combo: 'mod+k', allowInInput: true, run: () => dispatchUI({ type: 'overlay', overlay: ui.overlay?.kind === 'palette' ? null : { kind: 'palette' } }) },
    { combo: 'mod+z', when: noOverlay, run: () => store.undo() },
    { combo: 'mod+shift+z', when: noOverlay, run: () => store.redo() },
    { combo: 'mod+y', when: noOverlay, run: () => store.redo() },
    { combo: 'c', when: noOverlay, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } }) },
    { combo: '/', when: noOverlay, run: () => searchRef.current?.focus() },
    { combo: '?', when: noOverlay, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'help' } }) },
    { combo: 'g l', when: noOverlay, run: () => setView('list') },
    { combo: 'g b', when: noOverlay, run: () => setView('board') },
    { combo: 'j', when: noOverlay, run: () => moveFocus(1) },
    { combo: 'arrowdown', when: noOverlay, run: () => moveFocus(1) },
    { combo: 'k', when: noOverlay, run: () => moveFocus(-1) },
    { combo: 'arrowup', when: noOverlay, run: () => moveFocus(-1) },
    { combo: 'enter', when: () => noOverlay() && !!ui.focusedId, run: () => openIssue(ui.focusedId) },
    { combo: 'o', when: () => noOverlay() && !!ui.focusedId, run: () => openIssue(ui.focusedId) },
    { combo: 'x', when: () => noOverlay() && !!ui.focusedId, run: () => dispatchUI({ type: 'select/toggle', id: ui.focusedId! }) },
    { combo: 'mod+a', when: noOverlay, run: () => dispatchUI({ type: 'select/set', ids: order }) },
    { combo: 's', when: noOverlay, run: () => openPicker('status') },
    { combo: 'p', when: noOverlay, run: () => openPicker('priority') },
    { combo: 'shift+p', when: noOverlay, run: () => openPicker('project') },
    { combo: 'a', when: noOverlay, run: () => openPicker('assignee') },
    { combo: 'l', when: noOverlay, run: () => openPicker('labels') },
    { combo: 'shift+arrowright', when: noOverlay, run: () => shiftStatus(1) },
    { combo: 'shift+arrowleft', when: noOverlay, run: () => shiftStatus(-1) },
    { combo: 'mod+backspace', when: noOverlay, run: () => requestDelete(targetIds()) },
    { combo: 'delete', when: noOverlay, run: () => requestDelete(targetIds()) },
    { combo: 'escape', when: noOverlay, run: () => {
      if (openIssueId) navigate({ issue: null });
      else if (ui.selected.length) dispatchUI({ type: 'select/set', ids: [] });
      else if (ui.sidebarOpen) dispatchUI({ type: 'sidebar', open: false });
    } },
  ]);

  const commands: Command[] = useMemo(() => [
    { id: 'create', label: 'Create new issue', group: 'Issues', shortcut: 'c', icon: <Icon.Plus />, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } }) },
    { id: 'status', label: 'Change status…', group: 'Issues', shortcut: 's', icon: <StatusIcon status="in_progress" />, run: () => openPicker('status') },
    { id: 'priority', label: 'Set priority…', group: 'Issues', shortcut: 'p', icon: <Icon.Sort />, run: () => openPicker('priority') },
    { id: 'assign', label: 'Assign to…', group: 'Issues', shortcut: 'a', icon: <Icon.User />, run: () => openPicker('assignee') },
    { id: 'labels', label: 'Toggle labels…', group: 'Issues', shortcut: 'l', icon: <Icon.Tag />, run: () => openPicker('labels') },
    { id: 'delete', label: 'Delete issue(s)', group: 'Issues', shortcut: 'mod+backspace', icon: <Icon.Trash />, run: () => requestDelete(targetIds()) },
    { id: 'list', label: 'Go to list view', group: 'Navigation', shortcut: 'g l', icon: <Icon.List />, run: () => setView('list') },
    { id: 'board', label: 'Go to board view', group: 'Navigation', shortcut: 'g b', icon: <Icon.Board />, run: () => setView('board') },
    ...store.data().projects.map((p) => ({ id: `proj:${p.id}`, label: `Open project: ${p.name}`, group: 'Navigation', icon: <span className="dot dot--square" style={{ background: p.color }} />, run: () => navigate({ project: p.id, issue: null }) })),
    { id: 'all', label: 'Show all issues', group: 'Navigation', icon: <Icon.Inbox />, run: () => navigate({ project: null, issue: null }) },
    { id: 'undo', label: 'Undo', group: 'Workspace', shortcut: 'mod+z', icon: <Icon.Undo />, run: store.undo },
    { id: 'redo', label: 'Redo', group: 'Workspace', shortcut: 'mod+shift+z', icon: <Icon.Redo />, run: store.redo },
    { id: 'theme', label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`, group: 'Workspace', icon: theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />, run: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
    { id: 'clear', label: 'Clear filters', group: 'Workspace', icon: <Icon.Filter />, run: () => dispatchUI({ type: 'filters/clear' }) },
    { id: 'help', label: 'Keyboard shortcuts', group: 'Workspace', shortcut: '?', icon: <Icon.Keyboard />, run: () => dispatchUI({ type: 'overlay', overlay: { kind: 'help' } }) },
    { id: 'reset', label: 'Reset demo workspace', group: 'Workspace', icon: <Icon.Reset />, keywords: 'seed restore', run: () => { store.resetDemo(createSeed()); store.toast('Demo workspace restored', { action: { label: 'Undo', run: store.undo } }); } },
  ], [theme, openPicker, requestDelete, targetIds, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  const project = data.projects.find((p) => p.id === route.project);
  const title = project ? project.name : route.view === 'board' ? 'Board' : 'All issues';
  const totalIssues = Object.keys(data.issues).length;
  const hasFilters = activeFilterCount({ ...ui.filters, projectId: null }) > 0 || !!ui.filters.query;
  const idx = openIssueId ? order.indexOf(openIssueId) : -1;
  const closeOverlay = () => dispatchUI({ type: 'overlay', overlay: null });

  let content: React.ReactNode;
  if (!ready) content = <ListSkeleton />;
  else if (totalIssues === 0) content = (
    <EmptyState icon={<Icon.Inbox width={40} height={40} />} title="No issues yet" body="Create your first issue to start tracking work. Everything is saved in this browser."
      action={<div className="empty__actions"><button className="btn btn--primary" onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })}><Icon.Plus /> Create issue <Kbd combo="c" /></button>
        <button className="btn btn--ghost" onClick={() => store.resetDemo(createSeed())}>Load demo data</button></div>} />
  );
  else if (visible.length === 0) content = (
    <EmptyState icon={<Icon.Search width={40} height={40} />} title={hasFilters ? 'No issues match these filters' : 'Nothing in this project yet'}
      body={hasFilters ? `Nothing matches${ui.filters.query ? ` “${ui.filters.query}”` : ''} with the current filters.` : 'Issues added to this project will appear here.'}
      action={hasFilters ? <button className="btn btn--soft" onClick={() => dispatchUI({ type: 'filters/clear' })}>Clear filters</button>
        : <button className="btn btn--primary" onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })}><Icon.Plus /> New issue</button>} />
  );
  else content = route.view === 'board' ? <Board groups={groups} data={data} /> : <IssueList groups={groups} data={data} />;

  return (
    <UIContext.Provider value={ctx}>
      <a href="#main" className="skip-link">Skip to issues</a>
      <div className={`shell ${openIssueId ? 'has-detail' : ''}`}>
        <Sidebar view={route.view} projectId={route.project} open={ui.sidebarOpen}
          onNavigate={(view, p) => { navigate({ view, project: p, issue: null }); dispatchUI({ type: 'sidebar', open: false }); }}
          onCreate={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create' } })}
          onSearch={() => { dispatchUI({ type: 'sidebar', open: false }); searchRef.current?.focus(); }}
          onClose={() => dispatchUI({ type: 'sidebar', open: false })} />
        <main className="main" id="main">
          <Toolbar ref={searchRef} view={route.view} title={title} count={visible.length} onView={setView}
            onMenu={() => dispatchUI({ type: 'sidebar', open: true })} onPalette={() => dispatchUI({ type: 'overlay', overlay: { kind: 'palette' } })}
            onTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} theme={theme} />
          <div className={`content content--${route.view}`}>{content}</div>
          {ui.selected.length > 0 && (
            <div className="bulkbar" role="toolbar" aria-label="Bulk actions">
              <span><strong>{ui.selected.length}</strong> selected</span>
              <button className="btn btn--ghost" onClick={() => openPicker('status')}>Status <kbd className="kbd">S</kbd></button>
              <button className="btn btn--ghost" onClick={() => openPicker('priority')}>Priority <kbd className="kbd">P</kbd></button>
              <button className="btn btn--ghost hide-xs" onClick={() => openPicker('assignee')}>Assign <kbd className="kbd">A</kbd></button>
              <button className="btn btn--ghost hide-xs" onClick={() => openPicker('labels')}>Labels <kbd className="kbd">L</kbd></button>
              <button className="icon-btn" onClick={() => requestDelete(ui.selected)} aria-label="Delete selected"><Icon.Trash /></button>
              <button className="icon-btn" onClick={() => dispatchUI({ type: 'select/set', ids: [] })} aria-label="Clear selection"><Icon.Close /></button>
            </div>
          )}
        </main>
        {openIssueId && (
          <IssueDetail id={openIssueId} onClose={() => navigate({ issue: null })} onNavigate={openIssue}
            neighbours={{ prev: idx > 0 ? order[idx - 1] : null, next: idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null }} />
        )}
      </div>

      {ui.overlay?.kind === 'palette' && <CommandPalette commands={commands} onOpenIssue={(id) => openIssue(id)} onClose={closeOverlay} />}
      {ui.overlay?.kind === 'help' && <ShortcutsHelp onClose={closeOverlay} />}
      {ui.overlay?.kind === 'create' && <CreateIssueModal initialStatus={ui.overlay.status} projectId={route.project} onClose={closeOverlay} onCreated={(id) => { closeOverlay(); openIssue(id); }} />}
      {ui.overlay?.kind === 'picker' && <FieldPicker field={ui.overlay.field} ids={ui.overlay.ids} anchor={ui.overlay.anchor} onClose={closeOverlay} />}
      {ui.overlay?.kind === 'confirm-delete' && <ConfirmDelete ids={ui.overlay.ids} onConfirm={() => deleteNow((ui.overlay as { ids: string[] }).ids)} onClose={closeOverlay} />}
      <Toasts />
      <a className="clone-badge" href="../" title="About this build">
        <span className="clone-badge__dot" /> Clone Hackathon 2026 build · educational replica
      </a>
    </UIContext.Provider>
  );
}
