import { memo } from 'react';
import type { Issue, WorkspaceData } from '../domain/types';
import { useUI } from '../ui';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { isOverdue, relTime, shortDate } from './format';

interface Props { issue: Issue; data: WorkspaceData; focused: boolean; selected: boolean; selectionMode: boolean }

export const IssueRow = memo(function IssueRow({ issue, data, focused, selected, selectionMode }: Props) {
  const { dispatchUI, openIssue, openPicker } = useUI();
  const key = `${data.teamKey}-${issue.number}`;
  const assignee = data.members.find((m) => m.id === issue.assigneeId);
  const project = data.projects.find((p) => p.id === issue.projectId);
  const stop = (fn: (el: HTMLElement) => void) => (e: React.MouseEvent<HTMLElement>) => { e.stopPropagation(); fn(e.currentTarget); };

  return (
    <div
      id={`row-${issue.id}`}
      className={`row ${focused ? 'is-focused' : ''} ${selected ? 'is-selected' : ''}`}
      role="row"
      aria-selected={selected}
      tabIndex={-1}
      onMouseMove={() => dispatchUI({ type: 'focus', id: issue.id })}
      onClick={(e) => {
        if (e.shiftKey || e.metaKey || e.ctrlKey || selectionMode) dispatchUI({ type: 'select/toggle', id: issue.id });
        else openIssue(issue.id);
      }}
    >
      <span role="gridcell" className="row__check">
        <button className={`checkbox ${selected ? 'is-on' : ''}`} aria-label={`Select ${key}`} aria-pressed={selected} onClick={stop(() => dispatchUI({ type: 'select/toggle', id: issue.id }))}>
          {selected && <Icon.Check width={12} height={12} />}
        </button>
      </span>
      <button role="gridcell" className="row__icon" aria-label={`Priority: change for ${key}`} onClick={stop((el) => openPicker('priority', [issue.id], el))}><PriorityIcon priority={issue.priority} /></button>
      <span role="gridcell" className="row__key">{key}</span>
      <button role="gridcell" className="row__icon" aria-label={`Status: change for ${key}`} onClick={stop((el) => openPicker('status', [issue.id], el))}><StatusIcon status={issue.status} /></button>
      <span role="gridcell" className="row__title">{issue.title}</span>
      <span role="gridcell" className="row__meta">
        {issue.labelIds.slice(0, 2).map((l) => {
          const lab = data.labels.find((x) => x.id === l);
          return lab ? <span key={l} className="label-pill hide-md"><span className="dot" style={{ background: lab.color }} />{lab.name}</span> : null;
        })}
        {issue.labelIds.length > 2 && <span className="label-pill hide-md">+{issue.labelIds.length - 2}</span>}
        {project && <span className="label-pill hide-lg"><span className="dot dot--square" style={{ background: project.color }} />{project.name}</span>}
        {issue.dueDate && <span className={`due hide-sm ${isOverdue(issue.dueDate, issue.status) ? 'is-overdue' : ''}`} title={`Due ${issue.dueDate}`}><Icon.Calendar width={12} />{shortDate(issue.dueDate)}</span>}
        <span className="row__date hide-md" title={new Date(issue.updatedAt).toLocaleString()}>{relTime(issue.updatedAt)}</span>
        <button className="row__assignee" aria-label={`Assignee: ${assignee?.name ?? 'none'}. Change`} onClick={stop((el) => openPicker('assignee', [issue.id], el))}><Avatar member={assignee} size={20} /></button>
      </span>
    </div>
  );
});
