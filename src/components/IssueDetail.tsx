import { useEffect, useRef, useState } from 'react';
import { DESCRIPTION_MAX, PRIORITY_BY_ID, STATUS_BY_ID, TITLE_MAX } from '../domain/constants';
import { store, useData } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { relTime } from './format';

/** Right-hand detail drawer (full-screen sheet on mobile). Edits are coalesced into single undo steps. */
export function IssueDetail({ id, neighbours, onClose, onNavigate }: { id: string; neighbours: { prev: string | null; next: string | null }; onClose: () => void; onNavigate: (id: string) => void }) {
  const data = useData();
  const { openPicker, requestDelete } = useUI();
  const issue = data.issues[id];
  const [title, setTitle] = useState(issue?.title ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Sync local title when the issue changes externally (undo, other tab).
  useEffect(() => { if (issue) { setTitle(issue.title); setTitleError(null); } }, [issue?.title, id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { panelRef.current?.focus({ preventScroll: true }); }, [id]);
  useEffect(() => {
    const el = titleRef.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }
  }, [title]);

  if (!issue) {
    return (
      <aside className="detail" aria-label="Issue not found">
        <div className="detail__missing">
          <h2>Issue not found</h2>
          <p className="muted">It may have been deleted in another tab. Press <kbd className="kbd">⌘/Ctrl</kbd><kbd className="kbd">Z</kbd> to undo a deletion.</p>
          <button className="btn btn--soft" onClick={onClose}>Back to issues</button>
        </div>
      </aside>
    );
  }

  const key = `${data.teamKey}-${issue.number}`;
  const assignee = data.members.find((m) => m.id === issue.assigneeId);
  const project = data.projects.find((p) => p.id === issue.projectId);
  const update = (patch: Parameters<typeof store.dispatch>[0] extends infer A ? A extends { type: 'issue/update'; patch: infer P } ? P : never : never, label: string, coalesce?: string) =>
    store.dispatch({ type: 'issue/update', ids: [issue.id], patch, now: Date.now() }, label, coalesce);

  const commitTitle = (v: string) => {
    const t = v.trim();
    if (!t) { setTitleError('Title can’t be empty — previous title kept.'); return; }
    if (t.length > TITLE_MAX) { setTitleError(`Max ${TITLE_MAX} characters.`); return; }
    setTitleError(null);
    update({ title: t }, `Edit title of ${key}`, `title:${issue.id}`);
  };

  return (
    <aside ref={panelRef} className="detail" aria-label={`${key} details`} tabIndex={-1}
      onKeyDown={(e) => { if (e.key === 'Escape' && !(e.target as HTMLElement).closest('.overlay')) { e.stopPropagation(); (e.target as HTMLElement).blur?.(); onClose(); } }}>
      <header className="detail__head">
        <span className="chip chip--team">{key}</span>
        <div className="push" />
        <button className="icon-btn" disabled={!neighbours.prev} onClick={() => neighbours.prev && onNavigate(neighbours.prev)} aria-label="Previous issue"><Icon.Chevron style={{ transform: 'rotate(-90deg)' }} /></button>
        <button className="icon-btn" disabled={!neighbours.next} onClick={() => neighbours.next && onNavigate(neighbours.next)} aria-label="Next issue"><Icon.Chevron style={{ transform: 'rotate(90deg)' }} /></button>
        <button className="icon-btn" aria-label="Copy link" onClick={() => {
          const url = location.href;
          navigator.clipboard?.writeText(url).then(() => store.toast('Link copied'), () => store.toast('Clipboard unavailable', { tone: 'error' }));
        }}><Icon.Link /></button>
        <button className="icon-btn" aria-label="Delete issue" onClick={() => requestDelete([issue.id])}><Icon.Trash /></button>
        <button className="icon-btn" aria-label="Close panel" onClick={onClose}><Icon.Close /></button>
      </header>
      <div className="detail__body">
        <label className="sr-only" htmlFor="detail-title">Title</label>
        <textarea id="detail-title" ref={titleRef} className={`detail__title ${titleError ? 'has-error' : ''}`} rows={1} value={title}
          onChange={(e) => { setTitle(e.target.value); if (e.target.value.trim()) commitTitle(e.target.value); else setTitleError('Title can’t be empty — previous title kept.'); }}
          onBlur={() => { if (!title.trim()) { setTitle(issue.title); setTitleError(null); } }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
          aria-invalid={!!titleError} aria-describedby={titleError ? 'detail-title-err' : undefined} />
        {titleError && <p className="field-error" id="detail-title-err" role="alert">{titleError}</p>}
        <label className="sr-only" htmlFor="detail-desc">Description</label>
        <textarea id="detail-desc" className="detail__desc" placeholder="Add a description…" value={issue.description} maxLength={DESCRIPTION_MAX}
          onChange={(e) => update({ description: e.target.value }, `Edit description of ${key}`, `desc:${issue.id}`)} />

        <dl className="props">
          <div><dt>Status</dt><dd><button className="prop-btn" onClick={(e) => openPicker('status', [issue.id], e.currentTarget)}><StatusIcon status={issue.status} />{STATUS_BY_ID[issue.status].name}</button></dd></div>
          <div><dt>Priority</dt><dd><button className="prop-btn" onClick={(e) => openPicker('priority', [issue.id], e.currentTarget)}><PriorityIcon priority={issue.priority} />{PRIORITY_BY_ID[issue.priority].name}</button></dd></div>
          <div><dt>Assignee</dt><dd><button className="prop-btn" onClick={(e) => openPicker('assignee', [issue.id], e.currentTarget)}><Avatar member={assignee} size={18} />{assignee?.name ?? 'Unassigned'}</button></dd></div>
          <div><dt>Labels</dt><dd><button className="prop-btn prop-btn--wrap" onClick={(e) => openPicker('labels', [issue.id], e.currentTarget)}>
            {issue.labelIds.length ? issue.labelIds.map((l) => { const lab = data.labels.find((x) => x.id === l); return lab ? <span key={l} className="label-pill"><span className="dot" style={{ background: lab.color }} />{lab.name}</span> : null; }) : <><Icon.Tag /> Add label</>}
          </button></dd></div>
          <div><dt>Project</dt><dd><button className="prop-btn" onClick={(e) => openPicker('project', [issue.id], e.currentTarget)}>{project ? <span className="dot dot--square" style={{ background: project.color }} /> : <Icon.Folder />}{project?.name ?? 'No project'}</button></dd></div>
          <div><dt>Due date</dt><dd>
            <label className="prop-btn"><Icon.Calendar />
              <input type="date" className="date-input" value={issue.dueDate ?? ''} onChange={(e) => update({ dueDate: e.target.value || null }, `Due date of ${key}`)} aria-label="Due date" />
            </label>
          </dd></div>
        </dl>
        <div className="activity">
          <h3>Activity</h3>
          <p className="muted small">Created {relTime(issue.createdAt)} · Updated {relTime(issue.updatedAt)}</p>
        </div>
      </div>
    </aside>
  );
}
