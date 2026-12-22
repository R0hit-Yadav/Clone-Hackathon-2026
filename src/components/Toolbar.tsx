import { forwardRef } from 'react';
import { PRIORITIES, STATUSES } from '../domain/constants';
import type { Priority, SortKey, StatusId, ViewMode } from '../domain/types';
import { activeFilterCount } from '../store/selectors';
import { store, useData, useWorkspace } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { Kbd } from './Kbd';
import { useState } from 'react';
import { Picker } from './Picker';

interface Props { view: ViewMode; title: string; count: number; onView: (v: ViewMode) => void; onMenu: () => void; onPalette: () => void; onTheme: () => void; theme: string }

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'manual', label: 'Manual' }, { id: 'priority', label: 'Priority' }, { id: 'updated', label: 'Last updated' }, { id: 'created', label: 'Created' }, { id: 'due', label: 'Due date' },
];

export const Toolbar = forwardRef<HTMLInputElement, Props>(function Toolbar({ view, title, count, onView, onMenu, onPalette, onTheme, theme }, searchRef) {
  const { ui, dispatchUI } = useUI();
  const data = useData();
  const canUndo = useWorkspace((s) => s.history.past.length > 0);
  const canRedo = useWorkspace((s) => s.history.future.length > 0);
  const [menu, setMenu] = useState<null | { kind: 'filter' | 'sort'; x: number; y: number }>(null);
  const f = ui.filters;
  const nFilters = activeFilterCount({ ...f, projectId: null });

  const anchorOf = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.bottom + 6 }; };

  const filterItems = [
    ...STATUSES.map((s) => ({ id: `s:${s.id}`, label: s.name, group: 'Status', icon: <StatusIcon status={s.id} />, checked: f.statuses.includes(s.id) })),
    ...PRIORITIES.map((p) => ({ id: `p:${p.id}`, label: p.name, group: 'Priority', icon: <PriorityIcon priority={p.id} />, checked: f.priorities.includes(p.id) })),
    { id: 'a:none', label: 'No assignee', group: 'Assignee', icon: <Avatar member={null} size={16} />, checked: f.assignees.includes('none') },
    ...data.members.map((m) => ({ id: `a:${m.id}`, label: m.name, group: 'Assignee', icon: <Avatar member={m} size={16} />, checked: f.assignees.includes(m.id) })),
    ...data.labels.map((l) => ({ id: `l:${l.id}`, label: l.name, group: 'Label', icon: <span className="dot" style={{ background: l.color }} />, checked: f.labels.includes(l.id) })),
  ];
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const onFilter = (id: string) => {
    const [k, v] = [id.slice(0, 1), id.slice(2)];
    if (k === 's') dispatchUI({ type: 'filters', patch: { statuses: toggle(f.statuses, v as StatusId) } });
    if (k === 'p') dispatchUI({ type: 'filters', patch: { priorities: toggle(f.priorities, Number(v) as Priority) } });
    if (k === 'a') dispatchUI({ type: 'filters', patch: { assignees: toggle(f.assignees, v) } });
    if (k === 'l') dispatchUI({ type: 'filters', patch: { labels: toggle(f.labels, v) } });
  };

  return (
    <header className="toolbar">
      <div className="toolbar__row">
        <button className="icon-btn toolbar__menu" onClick={onMenu} aria-label="Open menu"><Icon.Menu /></button>
        <h1 className="toolbar__title">{title} <span className="toolbar__count" aria-label={`${count} issues`}>{count}</span></h1>
        <div className="seg" role="tablist" aria-label="View">
          <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'is-on' : ''} onClick={() => onView('list')} title="List (G then L)"><Icon.List /><span className="hide-sm">List</span></button>
          <button role="tab" aria-selected={view === 'board'} className={view === 'board' ? 'is-on' : ''} onClick={() => onView('board')} title="Board (G then B)"><Icon.Board /><span className="hide-sm">Board</span></button>
        </div>
        <div className="toolbar__spacer" />
        <button className="icon-btn hide-xs" onClick={() => store.undo()} disabled={!canUndo} aria-label="Undo" title="Undo (⌘Z)"><Icon.Undo /></button>
        <button className="icon-btn hide-xs" onClick={() => store.redo()} disabled={!canRedo} aria-label="Redo" title="Redo (⌘⇧Z)"><Icon.Redo /></button>
        <button className="icon-btn" onClick={onTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Icon.Sun /> : <Icon.Moon />}</button>
        <button className="btn btn--ghost palette-btn" onClick={onPalette} aria-label="Open command palette"><Icon.Search /><span className="hide-sm">Commands</span><Kbd combo="mod+k" /></button>
      </div>
      <div className="toolbar__row toolbar__row--filters">
        <div className="search">
          <Icon.Search />
          <input ref={searchRef} type="search" placeholder="Search issues or keys…" value={f.query}
            onChange={(e) => dispatchUI({ type: 'filters', patch: { query: e.target.value } })}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.currentTarget.blur(); if (f.query) dispatchUI({ type: 'filters', patch: { query: '' } }); } if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); e.currentTarget.blur(); } }}
            aria-label="Search issues" />
          {!f.query && <span className="search__hint"><kbd className="kbd">/</kbd></span>}
        </div>
        <button className={`btn btn--ghost ${nFilters ? 'is-active' : ''}`} onClick={(e) => setMenu({ kind: 'filter', ...anchorOf(e.currentTarget) })} aria-haspopup="dialog">
          <Icon.Filter /> Filter{nFilters ? <span className="badge">{nFilters}</span> : null}
        </button>
        <button className="btn btn--ghost" onClick={(e) => setMenu({ kind: 'sort', ...anchorOf(e.currentTarget) })} aria-haspopup="dialog">
          <Icon.Sort /><span className="hide-sm">Sort: </span>{SORTS.find((s) => s.id === ui.sort)?.label}
        </button>
        {view === 'list' && (
          <label className="toggle hide-sm"><input type="checkbox" checked={ui.showEmptyGroups} onChange={(e) => dispatchUI({ type: 'emptyGroups', show: e.target.checked })} /> Empty groups</label>
        )}
        {(nFilters > 0 || f.query) && <button className="btn btn--link" onClick={() => dispatchUI({ type: 'filters/clear' })}>Clear</button>}
      </div>
      {nFilters > 0 && (
        <div className="filter-chips" aria-label="Active filters">
          {f.statuses.map((s) => <button key={s} className="fchip" onClick={() => onFilter(`s:${s}`)}><StatusIcon status={s} />{STATUSES.find((x) => x.id === s)?.name}<Icon.Close width={10} /></button>)}
          {f.priorities.map((p) => <button key={p} className="fchip" onClick={() => onFilter(`p:${p}`)}><PriorityIcon priority={p} />{PRIORITIES[p].name}<Icon.Close width={10} /></button>)}
          {f.assignees.map((a) => <button key={a} className="fchip" onClick={() => onFilter(`a:${a}`)}><Avatar member={data.members.find((m) => m.id === a)} size={14} />{data.members.find((m) => m.id === a)?.name ?? 'No assignee'}<Icon.Close width={10} /></button>)}
          {f.labels.map((l) => { const lab = data.labels.find((x) => x.id === l); return <button key={l} className="fchip" onClick={() => onFilter(`l:${l}`)}><span className="dot" style={{ background: lab?.color }} />{lab?.name}<Icon.Close width={10} /></button>; })}
        </div>
      )}
      {menu?.kind === 'filter' && <Picker title="Filter" placeholder="Filter by status, priority, assignee, label…" multi items={filterItems} anchor={menu} onSelect={onFilter} onClose={() => setMenu(null)} />}
      {menu?.kind === 'sort' && <Picker title="Sort by" items={SORTS.map((s) => ({ id: s.id, label: s.label, checked: ui.sort === s.id }))} anchor={menu} onSelect={(id) => { dispatchUI({ type: 'sort', sort: id as SortKey }); }} onClose={() => setMenu(null)} />}
    </header>
  );
});
