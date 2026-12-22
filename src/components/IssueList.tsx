import { useEffect } from 'react';
import { STATUS_BY_ID } from '../domain/constants';
import type { WorkspaceData } from '../domain/types';
import type { Group } from '../store/selectors';
import { useUI } from '../ui';
import { Icon, StatusIcon } from './icons';
import { IssueRow } from './IssueRow';

export function IssueList({ groups, data }: { groups: Group[]; data: WorkspaceData }) {
  const { ui, dispatchUI } = useUI();
  const selectionMode = ui.selected.length > 0;

  useEffect(() => {
    if (ui.focusedId) document.getElementById(`row-${ui.focusedId}`)?.scrollIntoView({ block: 'nearest' });
  }, [ui.focusedId]);

  return (
    <div className="list" role="grid" aria-label="Issues grouped by status" aria-multiselectable="true">
      {groups.map((g) => (
        <section key={g.status} className="group" aria-labelledby={`grp-${g.status}`}>
          <div className="group-head" id={`grp-${g.status}`} role="row">
            <StatusIcon status={g.status} />
            <span className="group-head__name">{STATUS_BY_ID[g.status].name}</span>
            <span className="group-head__count">{g.issues.length}</span>
            <button className="icon-btn icon-btn--sm push" aria-label={`Create issue in ${STATUS_BY_ID[g.status].name}`} onClick={() => dispatchUI({ type: 'overlay', overlay: { kind: 'create', status: g.status } })}><Icon.Plus /></button>
          </div>
          {g.issues.length === 0 && <div className="group-empty">No issues</div>}
          {g.issues.map((i) => (
            <IssueRow key={i.id} issue={i} data={data} focused={ui.focusedId === i.id} selected={ui.selected.includes(i.id)} selectionMode={selectionMode} />
          ))}
        </section>
      ))}
    </div>
  );
}
