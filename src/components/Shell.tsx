import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { ISSUE_TYPES, PRIORITIES, STATUSES } from '../domain/constants';
import type { IssueType, Priority, StatusId, ViewMode } from '../domain/types';
import { activeFilterCount } from '../store/selectors';
import { store, useData, useWorkspace } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Icon, Logo, PriorityIcon, TypeIcon } from './icons';
import { Kbd } from './Kbd';
import { Picker } from './Picker';
import { Avatar, Lozenge } from './primitives';

/* ================= Top navigation ================= */
export function TopNav({ onCreate, onPalette, onHelp, onTheme, theme, onMenu, onReset }: {
  onCreate: () => void; onPalette: () => void; onHelp: () => void; onTheme: () => void; theme: string; onMenu: () => void; onReset: () => void;
}) {
  const data = useData();
  const me = data.members.find((m) => m.id === data.currentUserId);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  return (
    <header className="topnav">
      <button className="icon-btn topnav__menu" onClick={onMenu} aria-label="Open navigation"><Icon.Menu /></button>
      <a className="topnav__brand" href="#/board" aria-label="Tracklane home"><Logo size={24} /><span>Tracklane</span></a>
      <button className="topnav__search" onClick={onPalette} aria-label="Search (Ctrl+K)">
        <Icon.Search /><span>Search</span><span className="topnav__search-kbd"><Kbd combo="mod+k" /></span>
      </button>
      <button className="btn btn--primary topnav__create" onClick={onCreate} title="Create issue (C)"><Icon.Plus /><span>Create</span></button>
      <div className="topnav__right">
        <span className="clone-chip" title="Educational replica built for Clone Hackathon 2026">Clone Hackathon build</span>
        <button className="icon-btn" onClick={onHelp} aria-label="Keyboard shortcuts (?)"><Icon.Help /></button>
        <button className="icon-btn" onClick={onTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />}</button>
        <button className="avatar-btn" aria-label="Your profile and settings" aria-haspopup="dialog"
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.right - 260, y: r.bottom + 6 }); }}>
          <Avatar member={me} size={28} />
        </button>
      </div>
      {menu && (
        <Picker title="Account" anchor={menu} onClose={() => setMenu(null)}
          items={[
            { id: 'me', label: me?.name ?? 'You', hint: me?.role, icon: <Avatar member={me} size={20} />, group: 'Signed in (demo)' },
            { id: 'theme', label: theme === 'dark' ? 'Light theme' : 'Dark theme', icon: theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />, group: 'Preferences' },
            { id: 'help', label: 'Keyboard shortcuts', icon: <Icon.Keyboard />, shortcut: '?', group: 'Preferences' },
            { id: 'reset', label: 'Reset demo data', icon: <Icon.Reset />, group: 'Workspace' },
            { id: 'about', label: 'About this build', icon: <Icon.Help />, group: 'Workspace' },
          ]}
          onSelect={(id) => {
            if (id === 'theme') onTheme();
            if (id === 'help') onHelp();
            if (id === 'reset') onReset();
            if (id === 'about') location.href = '../';
          }} />
      )}
    </header>
  );
}

/* ================= Sidebar ================= */
export function Sidebar({ view, epicId, collapsed, mobileOpen, onNavigate, onToggle, onCloseMobile }: {
  view: ViewMode; epicId: string | null; collapsed: boolean; mobileOpen: boolean;
  onNavigate: (view: ViewMode, epic: string | null) => void; onToggle: () => void; onCloseMobile: () => void;
}) {
  const data = useData();
  const sync = useWorkspace((s) => s.sync);
  const open = Object.values(data.issues).filter((i) => i.status !== 'done');
  const counts = open.reduce<Record<string, number>>((a, i) => { if (i.epicId) a[i.epicId] = (a[i.epicId] ?? 0) + 1; return a; }, {});
  const item = (v: ViewMode, label: string, icon: React.ReactNode, shortcut: string) => {
    const active = view === v && !epicId;
    return (
      <button className={`nav-item ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => onNavigate(v, null)} title={`${label} (G then ${shortcut.toUpperCase()})`}>
        {icon}<span className="nav-item__label">{label}</span>
      </button>
    );
  };
  return (
    <>
      <div className={`scrim ${mobileOpen ? 'is-open' : ''}`} onClick={onCloseMobile} aria-hidden />
      <nav className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`} aria-label="Project navigation">
        <div className="sidebar__inner">
          <div className="sidebar__project">
            <span className="project-avatar" aria-hidden>{data.projectName.slice(0, 1)}</span>
            <div className="sidebar__project-text">
              <strong>{data.projectName}</strong>
              <span>Software project</span>
            </div>
          </div>
          <div className="sidebar__group">
            <div className="sidebar__heading">Planning</div>
            {item('summary', 'Summary', <Icon.Summary />, 's')}
            {item('board', 'Board', <Icon.Board />, 'b')}
            {item('list', 'List', <Icon.List />, 'l')}
          </div>
          <div className="sidebar__group">
            <div className="sidebar__heading">Epics</div>
            {data.epics.map((e) => (
              <button key={e.id} className={`nav-item ${epicId === e.id ? 'is-active' : ''}`} aria-current={epicId === e.id ? 'page' : undefined}
                onClick={() => onNavigate(view === 'summary' ? 'board' : view, epicId === e.id ? null : e.id)}>
                <span className="epic-swatch" style={{ background: e.color }} /><span className="nav-item__label">{e.name}</span>
                <span className="nav-item__count">{counts[e.id] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="sidebar__foot">
            <span className={`sync sync--${sync}`} title="Your data is stored in this browser">
              <span className="sync__dot" />
              {sync === 'saving' ? 'Saving…' : sync === 'saved' ? 'All changes saved' : 'Not saved (memory only)'}
            </span>
            <span className="sidebar__note">Clone Hackathon 2026 · educational replica</span>
          </div>
        </div>
        <button className="sidebar__toggle" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'} title={collapsed ? 'Expand [' : 'Collapse ['}>
          <Icon.ChevronLeft />
        </button>
      </nav>
    </>
  );
}

/* ================= Project header with sliding tab indicator ================= */
const TABS: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  { id: 'summary', label: 'Summary', icon: <Icon.Summary /> },
  { id: 'board', label: 'Board', icon: <Icon.Board /> },
  { id: 'list', label: 'List', icon: <Icon.List /> },
];

export function ProjectHeader({ view, epicName, onView, onClearEpic }: { view: ViewMode; epicName: string | null; onView: (v: ViewMode) => void; onClearEpic: () => void }) {
  const data = useData();
  const tabsRef = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${view}"]`);
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
  }, [view]);
  return (
    <div className="project-header">
      <nav className="crumbs" aria-label="Breadcrumb">
        <span>Projects</span><Icon.ChevronRight width={12} />
        <span>{data.projectName}</span>
        {epicName && <><Icon.ChevronRight width={12} /><span className="crumbs__epic">{epicName}<button className="crumbs__clear" onClick={onClearEpic} aria-label="Clear epic filter"><Icon.Close width={12} /></button></span></>}
      </nav>
      <h1 className="project-title">{epicName ?? data.projectName}</h1>
      <div className="tabs" role="tablist" aria-label="Views" ref={tabsRef}>
        {TABS.map((t) => (
          <button key={t.id} data-tab={t.id} role="tab" aria-selected={view === t.id} className={`tab ${view === t.id ? 'is-active' : ''}`} onClick={() => onView(t.id)}>
            {t.icon}{t.label}
          </button>
        ))}
        {ind && <span className="tabs__indicator" style={{ transform: `translateX(${ind.left}px)`, width: ind.width }} aria-hidden />}
      </div>
    </div>
  );
}

/* ================= Filter bar ================= */
export const FilterBar = forwardRef<HTMLInputElement, { view: ViewMode; count: number }>(function FilterBar({ view, count }, searchRef) {
  const { ui, dispatchUI } = useUI();
  const data = useData();
  const canUndo = useWorkspace((s) => s.history.past.length > 0);
  const canRedo = useWorkspace((s) => s.history.future.length > 0);
  const [menu, setMenu] = useState<null | { x: number; y: number }>(null);
  const f = ui.filters;
  const n = activeFilterCount(f) - f.assignees.length - (f.onlyMine ? 1 : 0);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const extra = Math.max(0, data.members.length - 5);

  const onFilter = (id: string) => {
    const [k, v] = [id.slice(0, 1), id.slice(2)];
    if (k === 't') dispatchUI({ type: 'filters', patch: { types: toggle(f.types, v as IssueType) } });
    if (k === 'p') dispatchUI({ type: 'filters', patch: { priorities: toggle(f.priorities, Number(v) as Priority) } });
    if (k === 's') dispatchUI({ type: 'filters', patch: { statuses: toggle(f.statuses, v as StatusId) } });
    if (k === 'l') dispatchUI({ type: 'filters', patch: { labels: toggle(f.labels, v) } });
  };

  return (
    <div className="filterbar">
      <div className="filterbar__search">
        <Icon.Search />
        <input ref={searchRef} type="search" value={f.query} placeholder={view === 'list' ? 'Search list' : 'Search board'} aria-label="Search issues"
          onChange={(e) => dispatchUI({ type: 'filters', patch: { query: e.target.value } })}
          onKeyDown={(e) => { if (e.key === 'Escape') { if (f.query) dispatchUI({ type: 'filters', patch: { query: '' } }); e.currentTarget.blur(); } if (e.key === 'Enter') e.currentTarget.blur(); }} />
      </div>
      <div className="avatar-filter" role="group" aria-label="Filter by assignee">
        {data.members.slice(0, 5).map((m, i) => {
          const on = f.assignees.includes(m.id);
          return (
            <button key={m.id} className={`avatar-filter__btn ${on ? 'is-on' : ''}`} style={{ zIndex: on ? 10 : 5 - i }} aria-pressed={on}
              onClick={() => dispatchUI({ type: 'filters', patch: { assignees: toggle(f.assignees, m.id) } })} title={m.name}>
              <Avatar member={m} size={32} ring />
            </button>
          );
        })}
        {extra > 0 && <span className="avatar-filter__more" title={data.members.slice(5).map((m) => m.name).join(', ')}>+{extra}</span>}
      </div>
      <button className={`btn btn--subtle ${f.onlyMine ? 'is-selected' : ''}`} aria-pressed={f.onlyMine} onClick={() => dispatchUI({ type: 'filters', patch: { onlyMine: !f.onlyMine } })}>Only my issues</button>
      <button className={`btn btn--subtle ${n ? 'is-selected' : ''}`} aria-haspopup="dialog"
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom + 4 }); }}>
        <Icon.Filter /> Filter{n ? <span className="count-badge">{n}</span> : null}<Icon.ChevronDown width={14} />
      </button>
      {(activeFilterCount(f) > 0 || f.query) && <button className="btn btn--link" onClick={() => dispatchUI({ type: 'filters/clear' })}>Clear filters</button>}
      <div className="push" />
      <span className="filterbar__count" aria-live="polite">{count} {count === 1 ? 'issue' : 'issues'}</span>
      <button className="icon-btn" onClick={() => store.undo()} disabled={!canUndo} aria-label="Undo (Ctrl+Z)" title="Undo"><Icon.Undo /></button>
      <button className="icon-btn" onClick={() => store.redo()} disabled={!canRedo} aria-label="Redo (Ctrl+Shift+Z)" title="Redo"><Icon.Redo /></button>
      {menu && (
        <Picker title="Filter" placeholder="Filter by type, status, priority, label" multi anchor={menu} onClose={() => setMenu(null)} onSelect={onFilter}
          items={[
            ...ISSUE_TYPES.map((t) => ({ id: `t:${t.id}`, label: t.name, group: 'Type', icon: <TypeIcon type={t.id} />, checked: f.types.includes(t.id) })),
            ...STATUSES.map((s) => ({ id: `s:${s.id}`, label: s.name, group: 'Status', render: <Lozenge status={s.id} />, checked: f.statuses.includes(s.id) })),
            ...PRIORITIES.map((p) => ({ id: `p:${p.id}`, label: p.name, group: 'Priority', icon: <PriorityIcon priority={p.id} />, checked: f.priorities.includes(p.id) })),
            ...data.labels.map((l) => ({ id: `l:${l.id}`, label: l.name, group: 'Label', icon: <span className="tag__dot" style={{ background: l.color }} />, checked: f.labels.includes(l.id) })),
          ]} />
      )}
    </div>
  );
});
