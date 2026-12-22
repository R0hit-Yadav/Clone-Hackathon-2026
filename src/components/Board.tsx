import { memo, useEffect, useState } from 'react';
import { STATUS_BY_ID } from '../domain/constants';
import type { Issue, StatusId, WorkspaceData } from '../domain/types';
import type { Group } from '../store/selectors';
import { store } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { isOverdue, shortDate } from './format';

const Card = memo(function Card({ issue, data, focused, selected, dragging }: { issue: Issue; data: WorkspaceData; focused: boolean; selected: boolean; dragging: boolean }) {
  const { dispatchUI, openIssue, openPicker } = useUI();
  const assignee = data.members.find((m) => m.id === issue.assigneeId);
  return (
    <article
      id={`card-${issue.id}`}
      className={`card ${focused ? 'is-focused' : ''} ${selected ? 'is-selected' : ''} ${dragging ? 'is-dragging' : ''}`}
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/x-issue', issue.id); e.dataTransfer.effectAllowed = 'move'; dispatchUI({ type: 'focus', id: issue.id }); }}
      onMouseMove={() => dispatchUI({ type: 'focus', id: issue.id })}
      onClick={(e) => (e.shiftKey || e.metaKey || e.ctrlKey ? dispatchUI({ type: 'select/toggle', id: issue.id }) : openIssue(issue.id))}
      aria-label={`${data.teamKey}-${issue.number}: ${issue.title}`}
      aria-selected={selected}
    >
      <div className="card__top">
        <span className="card__key">{data.teamKey}-{issue.number}</span>
        <button className="card__assignee" aria-label="Change assignee" onClick={(e) => { e.stopPropagation(); openPicker('assignee', [issue.id], e.currentTarget); }}><Avatar member={assignee} size={18} /></button>
      </div>
      <div className="card__title">
        <button className="row__icon" aria-label="Change status" onClick={(e) => { e.stopPropagation(); openPicker('status', [issue.id], e.currentTarget); }}><StatusIcon status={issue.status} /></button>
        <span>{issue.title}</span>
      </div>
      <div className="card__meta">
        <button className="chip-btn chip-btn--xs" aria-label="Change priority" onClick={(e) => { e.stopPropagation(); openPicker('priority', [issue.id], e.currentTarget); }}><PriorityIcon priority={issue.priority} /></button>
        {issue.labelIds.slice(0, 2).map((l) => { const lab = data.labels.find((x) => x.id === l); return lab ? <span key={l} className="label-pill"><span className="dot" style={{ background: lab.color }} />{lab.name}</span> : null; })}
        {issue.dueDate && <span className={`due ${isOverdue(issue.dueDate, issue.status) ? 'is-overdue' : ''}`}><Icon.Calendar width={12} />{shortDate(issue.dueDate)}</span>}
      </div>
    </article>
  );
});

/**
 * Kanban board. Pointer: native drag & drop with an insertion indicator.
 * Keyboard: Shift+←/→ moves the focused card between columns (see App hotkeys).
 */
export function Board({ groups, data }: { groups: Group[]; data: WorkspaceData }) {
  const { ui, dispatchUI } = useUI();
  const [drop, setDrop] = useState<{ status: StatusId; beforeId: string | null } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    if (ui.focusedId) document.getElementById(`card-${ui.focusedId}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [ui.focusedId]);

  const onDragOver = (e: React.DragEvent, status: StatusId, issues: Issue[]) => {
    if (!e.dataTransfer.types.includes('text/x-issue')) return;
    e.preventDefault();
    const cards = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.card'));
    const idx = cards.findIndex((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    const beforeId = idx === -1 ? null : issues[idx]?.id ?? null;
    if (drop?.status !== status || drop.beforeId !== beforeId) setDrop({ status, beforeId });
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/x-issue');
    if (id && drop) {
      const issue = data.issues[id];
      if (issue && drop.beforeId !== id) {
        store.dispatch({ type: 'issue/move', id, status: drop.status, beforeId: drop.beforeId, now: Date.now() },
          issue.status === drop.status ? `Reorder ${data.teamKey}-${issue.number}` : `Move ${data.teamKey}-${issue.number} → ${STATUS_BY_ID[drop.status].name}`);
      }
    }
    setDrop(null); setDragId(null);
  };

  return (
    <div className="board" onDragStart={(e) => setDragId((e.target as HTMLElement).id.replace('card-', ''))} onDragEnd={() => { setDrop(null); setDragId(null); }}>
      {groups.map((g) => (
        <section key={g.status} className={`column ${drop?.status === g.status ? 'is-over' : ''}`} aria-label={`${STATUS_BY_ID[g.status].name}, ${g.issues.length} issues`}
          onDragOver={(e) => onDragOver(e, g.status, g.issues)} onDrop={onDrop} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrop(null); }}>
          <header className="column__head">
            <StatusIcon status={g.status} /> <span>{STATUS_BY_ID[g.status].name}</span> <span className="group-head__count">{g.issues.length}</span>
            <button className="icon-btn icon-btn--sm push" aria-label={`Create issue in ${STATUS_BY_ID[g.status].name}`} onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create', status: g.status } })}><Icon.Plus /></button>
          </header>
          <div className="column__body">
            {g.issues.map((i) => (
              <div key={i.id} className="card-slot">
                {drop?.status === g.status && drop.beforeId === i.id && <div className="drop-line" />}
                <Card issue={i} data={data} focused={ui.focusedId === i.id} selected={ui.selected.includes(i.id)} dragging={dragId === i.id} />
              </div>
            ))}
            {drop?.status === g.status && drop.beforeId === null && <div className="drop-line" />}
            {g.issues.length === 0 && <div className="column__empty">Drop issues here</div>}
          </div>
        </section>
      ))}
    </div>
  );
}
