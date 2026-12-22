import { memo, useEffect, useState } from 'react';
import { PRIORITY_BY_ID } from '../domain/constants';
import { uid } from '../domain/ids';
import type { Issue, Sort, SortKey, WorkspaceData } from '../domain/types';
import { store } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { Avatar, dueState, EpicTag, Lozenge, memberOf, relTime, shortDate } from './primitives';

const COLS: { key: SortKey | null; label: string; cls: string }[] = [
  { key: null, label: '', cls: 'c-check' },
  { key: null, label: 'Type', cls: 'c-type' },
  { key: 'key', label: 'Key', cls: 'c-key' },
  { key: 'title', label: 'Summary', cls: 'c-title' },
  { key: 'status', label: 'Status', cls: 'c-status' },
  { key: 'assignee', label: 'Assignee', cls: 'c-assignee' },
  { key: 'priority', label: 'Priority', cls: 'c-priority' },
  { key: 'points', label: 'Pts', cls: 'c-points' },
  { key: 'due', label: 'Due date', cls: 'c-due' },
  { key: 'updated', label: 'Updated', cls: 'c-updated' },
];

const Row = memo(function Row({ issue, data, focused, selected }: { issue: Issue; data: WorkspaceData; focused: boolean; selected: boolean }) {
  const { dispatchUI, openIssue, openPicker } = useUI();
  const key = `${data.projectKey}-${issue.number}`;
  const assignee = memberOf(data, issue.assigneeId);
  const epic = data.epics.find((e) => e.id === issue.epicId);
  const due = dueState(issue.dueDate, issue.status);
  const stop = (fn: (el: HTMLElement) => void) => (e: React.MouseEvent<HTMLElement>) => { e.stopPropagation(); fn(e.currentTarget); };
  return (
    <tr id={`row-${issue.id}`} data-flip-id={issue.id} className={`${focused ? 'is-focused' : ''} ${selected ? 'is-selected' : ''}`} aria-selected={selected}
      onMouseEnter={() => dispatchUI({ type: 'focus', id: issue.id })}
      onClick={(e) => (e.shiftKey || e.metaKey || e.ctrlKey ? dispatchUI({ type: 'select/toggle', id: issue.id }) : openIssue(issue.id))}>
      <td className="c-check">
        <label className="cb" onClick={(e) => e.stopPropagation()}>
          <input type="checkbox" checked={selected} onChange={() => dispatchUI({ type: 'select/toggle', id: issue.id })} aria-label={`Select ${key}`} />
          <span className="cb__box" aria-hidden><Icon.Check width={12} height={12} /></span>
        </label>
      </td>
      <td className="c-type"><TypeIcon type={issue.type} /></td>
      <td className="c-key"><a href={`#/list?issue=${key}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); openIssue(issue.id); }} className={issue.status === 'done' ? 'is-done' : ''}>{key}</a></td>
      <td className="c-title"><span className="c-title__text">{issue.title}</span>{epic && <EpicTag name={epic.name} color={epic.color} />}</td>
      <td className="c-status"><button className="cell-btn" onClick={stop((el) => openPicker('status', [issue.id], el))} aria-label={`Status ${issue.status}. Change`}><Lozenge status={issue.status} interactive chevron /></button></td>
      <td className="c-assignee"><button className="cell-btn" onClick={stop((el) => openPicker('assignee', [issue.id], el))}><Avatar member={assignee} size={24} /><span>{assignee?.name ?? 'Unassigned'}</span></button></td>
      <td className="c-priority"><button className="cell-btn" onClick={stop((el) => openPicker('priority', [issue.id], el))}><PriorityIcon priority={issue.priority} /><span>{PRIORITY_BY_ID[issue.priority].name}</span></button></td>
      <td className="c-points"><button className="cell-btn" onClick={stop((el) => openPicker('points', [issue.id], el))}>{issue.points ?? <span className="muted">–</span>}</button></td>
      <td className={`c-due ${due ? `due--${due}` : ''}`}>{issue.dueDate ? shortDate(issue.dueDate) : <span className="muted">–</span>}</td>
      <td className="c-updated" title={new Date(issue.updatedAt).toLocaleString()}>{relTime(issue.updatedAt)}</td>
    </tr>
  );
});

export function ListView({ issues, data, sort, epicId }: { issues: Issue[]; data: WorkspaceData; sort: Sort; epicId: string | null }) {
  const { ui, dispatchUI } = useUI();
  const [title, setTitle] = useState('');
  const allSelected = issues.length > 0 && issues.every((i) => ui.selected.includes(i.id));
  useEffect(() => {
    if (ui.focusedId) document.getElementById(`row-${ui.focusedId}`)?.scrollIntoView({ block: 'nearest' });
  }, [ui.focusedId]);

  const onSort = (key: SortKey) => dispatchUI({ type: 'sort', sort: sort.key === key ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'updated' || key === 'key' ? 'desc' : 'asc' } });
  const create = () => {
    const t = title.trim();
    if (!t) return;
    store.dispatch({ type: 'issue/create', now: Date.now(), issue: { id: uid('iss'), type: 'task', title: t.slice(0, 255), description: '', status: 'todo', priority: 3, assigneeId: null, reporterId: data.currentUserId, labelIds: [], epicId, points: null, dueDate: null } }, `Create ${data.projectKey}-${data.nextNumber}`);
    setTitle('');
  };

  return (
    <div className="table-wrap">
      <table className="issue-table" aria-label="Issues" aria-rowcount={issues.length}>
        <thead>
          <tr>
            {COLS.map((c) => (
              <th key={c.cls} className={c.cls} scope="col" aria-sort={c.key && sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                {c.cls === 'c-check' ? (
                  <label className="cb">
                    <input type="checkbox" checked={allSelected} onChange={() => dispatchUI({ type: 'select/set', ids: allSelected ? [] : issues.map((i) => i.id) })} aria-label="Select all" />
                    <span className="cb__box" aria-hidden><Icon.Check width={12} height={12} /></span>
                  </label>
                ) : c.key ? (
                  <button className={`th-btn ${sort.key === c.key ? 'is-sorted' : ''}`} onClick={() => onSort(c.key!)}>
                    {c.label}{sort.key === c.key ? (sort.dir === 'asc' ? <Icon.ArrowUp width={12} /> : <Icon.ArrowDown width={12} />) : <Icon.Sort width={12} className="th-btn__idle" />}
                  </button>
                ) : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {issues.map((i) => <Row key={i.id} issue={i} data={data} focused={ui.focusedId === i.id} selected={ui.selected.includes(i.id)} />)}
        </tbody>
      </table>
      <div className="table-create">
        <Icon.Plus />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Create issue — type a summary and press Enter" maxLength={255} aria-label="Quick create issue"
          onKeyDown={(e) => { if (e.key === 'Enter') create(); if (e.key === 'Escape') { setTitle(''); e.currentTarget.blur(); } }} />
      </div>
    </div>
  );
}
