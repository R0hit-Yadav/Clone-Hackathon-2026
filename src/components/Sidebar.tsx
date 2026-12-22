import { useData, useWorkspace } from '../store/workspaceStore';
import type { ViewMode } from '../domain/types';
import { Icon } from './icons';
import { Kbd } from './Kbd';

interface Props {
  view: ViewMode;
  projectId: string | null;
  open: boolean;
  onNavigate: (view: ViewMode, project: string | null) => void;
  onCreate: () => void;
  onSearch: () => void;
  onClose: () => void;
}

export function Sidebar({ view, projectId, open, onNavigate, onCreate, onSearch, onClose }: Props) {
  const data = useData();
  const sync = useWorkspace((s) => s.sync);
  const counts = Object.values(data.issues).reduce<Record<string, number>>((acc, i) => {
    if (i.status !== 'done' && i.status !== 'canceled') { acc.all = (acc.all ?? 0) + 1; if (i.projectId) acc[i.projectId] = (acc[i.projectId] ?? 0) + 1; }
    return acc;
  }, {});

  return (
    <>
      <div className={`scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden />
      <nav className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Workspace">
        <div className="sidebar__brand">
          <span className="logo" aria-hidden><svg viewBox="0 0 32 32" width="20" height="20"><rect width="32" height="32" rx="8" fill="var(--accent)" /><path d="M9 11h14M9 16h10M9 21h6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg></span>
          <span className="sidebar__name">Tracklane</span>
          <button className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu"><Icon.Close /></button>
        </div>
        <div className="sidebar__actions">
          <button className="btn btn--soft btn--block" onClick={onCreate}><Icon.Plus /> New issue <span className="push"><Kbd combo="c" /></span></button>
          <button className="icon-btn icon-btn--boxed" onClick={onSearch} aria-label="Search (/)"><Icon.Search /></button>
        </div>
        <div className="sidebar__section">
          <div className="sidebar__label">Team · {data.teamKey}</div>
          <button className={`nav-item ${!projectId && view === 'list' ? 'is-active' : ''}`} onClick={() => onNavigate('list', null)} aria-current={!projectId && view === 'list' ? 'page' : undefined}>
            <Icon.List /> Issues <span className="nav-count">{counts.all ?? 0}</span>
          </button>
          <button className={`nav-item ${!projectId && view === 'board' ? 'is-active' : ''}`} onClick={() => onNavigate('board', null)} aria-current={!projectId && view === 'board' ? 'page' : undefined}>
            <Icon.Board /> Board
          </button>
        </div>
        <div className="sidebar__section">
          <div className="sidebar__label">Projects</div>
          {data.projects.map((p) => (
            <button key={p.id} className={`nav-item ${projectId === p.id ? 'is-active' : ''}`} onClick={() => onNavigate(view, p.id)} aria-current={projectId === p.id ? 'page' : undefined}>
              <span className="dot dot--square" style={{ background: p.color }} /> {p.name} <span className="nav-count">{counts[p.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="sidebar__foot">
          <span className={`sync sync--${sync}`} title="Persistence status">
            <span className="sync__dot" />
            {sync === 'saving' ? 'Saving…' : sync === 'saved' ? 'Saved locally · tabs in sync' : sync === 'memory-only' ? 'Memory only (not persisted)' : ''}
          </span>
        </div>
      </nav>
    </>
  );
}
