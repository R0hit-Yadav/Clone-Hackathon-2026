import { useEffect, useRef, useState } from 'react';
import { COMMENT_MAX, DESCRIPTION_MAX, PRIORITY_BY_ID, STATUS_BY_ID, TITLE_MAX, TYPE_BY_ID } from '../domain/constants';
import { uid } from '../domain/ids';
import type { Activity, ActivityField, Priority, StatusId, WorkspaceData } from '../domain/types';
import { useDialog } from '../hooks/useDialog';
import { store, useData } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { Avatar, dueState, EpicTag, LabelTag, longDateTime, Lozenge, memberOf, relTime, shortDate } from './primitives';

const FIELD_NAMES: Record<ActivityField, string> = {
  status: 'Status', priority: 'Priority', assigneeId: 'Assignee', title: 'Summary', description: 'Description', labelIds: 'Labels', epicId: 'Epic', points: 'Story points', dueDate: 'Due date', type: 'Issue type',
};

function fmtValue(field: ActivityField, v: string | null | undefined, data: WorkspaceData) {
  if (v === null || v === undefined || v === '') return <em className="muted">None</em>;
  switch (field) {
    case 'status': return <Lozenge status={v as StatusId} />;
    case 'priority': return <span className="inline-val"><PriorityIcon priority={Number(v) as Priority} />{PRIORITY_BY_ID[Number(v) as Priority]?.name}</span>;
    case 'assigneeId': return <span className="inline-val">{memberOf(data, v)?.name ?? 'Former member'}</span>;
    case 'epicId': return <span className="inline-val">{data.epics.find((e) => e.id === v)?.name ?? v}</span>;
    case 'labelIds': return <span className="inline-val">{v.split(',').map((l) => data.labels.find((x) => x.id === l)?.name ?? l).join(', ')}</span>;
    case 'type': return <span className="inline-val">{TYPE_BY_ID[v as keyof typeof TYPE_BY_ID]?.name ?? v}</span>;
    case 'dueDate': return <span className="inline-val">{shortDate(v)}</span>;
    case 'title': case 'description': return <span className="inline-val inline-val--text">{v.length > 80 ? `${v.slice(0, 80)}…` : v}</span>;
    default: return <span className="inline-val">{v}</span>;
  }
}

export function ActivityLine({ a, data, withIssue, onOpen }: { a: Activity; data: WorkspaceData; withIssue?: boolean; onOpen?: (id: string) => void }) {
  const who = memberOf(data, a.actorId)?.name ?? 'Someone';
  const issue = data.issues[a.issueId];
  const ref = withIssue && issue ? (
    <button className="link-btn" onClick={() => onOpen?.(issue.id)}><TypeIcon type={issue.type} size={14} />{data.projectKey}-{issue.number}</button>
  ) : null;
  return (
    <p className="activity-line">
      <strong>{who}</strong>{' '}
      {a.kind === 'created'
        ? <>created {ref ?? 'the issue'}</>
        : <>changed {a.field ? FIELD_NAMES[a.field] : 'a field'} {ref && <>on {ref}</>}{a.field !== 'description' && a.field !== 'title' && <span className="change">{fmtValue(a.field!, a.from, data)}<Icon.ChevronRight width={12} />{fmtValue(a.field!, a.to, data)}</span>}</>}
      <span className="activity-line__time" title={longDateTime(a.at)}>{relTime(a.at)}</span>
    </p>
  );
}

/** Click-to-edit text with Save/Cancel, matching tracker conventions. */
function InlineText({ value, onSave, multiline, placeholder, validate, label, className }: {
  value: string; onSave: (v: string) => void; multiline?: boolean; placeholder: string; validate?: (v: string) => string | null; label: string; className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!editing) setDraft(value); }, [value, editing]);
  useEffect(() => {
    if (editing && ref.current) { ref.current.focus(); ref.current.setSelectionRange(ref.current.value.length, ref.current.value.length); autosize(ref.current); }
  }, [editing]);
  const autosize = (el: HTMLTextAreaElement) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; };
  const save = () => {
    const v = multiline ? draft.replace(/\s+$/, '') : draft.trim();
    const e = validate?.(v) ?? null;
    if (e) { setErr(e); ref.current?.focus(); return; }
    if (v !== value) onSave(v);
    setEditing(false); setErr(null);
  };
  const cancel = () => { setDraft(value); setEditing(false); setErr(null); };
  if (!editing) {
    return (
      <div className={`inline-text ${className ?? ''} ${!value ? 'is-empty' : ''}`} role="button" tabIndex={0} aria-label={`Edit ${label}`}
        onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) setEditing(true); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setEditing(true); } }}>
        {value ? (multiline ? value.split('\n').map((l, i) => <p key={i}>{l || '\u00a0'}</p>) : value) : <span className="placeholder">{placeholder}</span>}
      </div>
    );
  }
  return (
    <div className={`inline-edit ${className ?? ''}`}>
      <textarea ref={ref} className={`input ${err ? 'is-invalid' : ''}`} value={draft} rows={multiline ? 6 : 1} aria-label={label}
        maxLength={multiline ? DESCRIPTION_MAX : TITLE_MAX + 50} aria-invalid={!!err}
        onChange={(e) => { setDraft(e.target.value); autosize(e.target); if (err) setErr(null); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
          if (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
        }} />
      {err && <p className="field-error" role="alert"><span aria-hidden>⚠</span> {err}</p>}
      <div className="inline-edit__actions">
        {multiline ? <>
          <button className="btn btn--primary btn--sm" onClick={save}>Save</button>
          <button className="btn btn--subtle btn--sm" onClick={cancel}>Cancel</button>
          <span className="muted small">⌘/Ctrl + Enter to save</span>
        </> : <>
          <button className="square-btn" onClick={save} aria-label="Save"><Icon.Check /></button>
          <button className="square-btn" onClick={cancel} aria-label="Cancel"><Icon.Close /></button>
        </>}
      </div>
    </div>
  );
}

function CommentBox({ issueId, data }: { issueId: string; data: WorkspaceData }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const me = memberOf(data, data.currentUserId);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey && !['INPUT', 'TEXTAREA'].includes(t.tagName) && !t.isContentEditable && !document.querySelector('.picker')) {
        e.preventDefault(); setOpen(true); setTimeout(() => ref.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  const save = () => {
    const b = body.trim();
    if (!b) return;
    store.dispatch({ type: 'comment/add', comment: { id: uid('cm'), issueId, authorId: data.currentUserId, body: b, createdAt: Date.now(), editedAt: null } }, 'Add comment');
    setBody(''); setOpen(false);
  };
  return (
    <div className="comment-box">
      <Avatar member={me} size={32} />
      <div className="comment-box__main">
        {!open ? (
          <>
            <button className="comment-box__fake" onClick={() => setOpen(true)}>Add a comment…</button>
            <p className="protip"><strong>Pro tip:</strong> press <kbd className="kbd">M</kbd> to comment</p>
          </>
        ) : (
          <>
            <textarea ref={ref} className="input" rows={3} value={body} maxLength={COMMENT_MAX} placeholder="Add a comment…" aria-label="Comment"
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } if (e.key === 'Escape') { e.stopPropagation(); if (!body) setOpen(false); else (e.target as HTMLElement).blur(); } }} />
            <div className="inline-edit__actions">
              <button className="btn btn--primary btn--sm" disabled={!body.trim()} onClick={save}>Save</button>
              <button className="btn btn--subtle btn--sm" onClick={() => { setBody(''); setOpen(false); }}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CommentItem({ id, data }: { id: string; data: WorkspaceData }) {
  const c = data.comments[id];
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(c.body);
  const author = memberOf(data, c.authorId);
  const mine = c.authorId === data.currentUserId;
  return (
    <li className="comment">
      <Avatar member={author} size={32} />
      <div className="comment__main">
        <div className="comment__head"><strong>{author?.name ?? 'Former member'}</strong><span title={longDateTime(c.createdAt)}>{relTime(c.createdAt)}</span>{c.editedAt && <span className="muted">· Edited</span>}</div>
        {editing ? (
          <>
            <textarea className="input" rows={3} value={body} maxLength={COMMENT_MAX} autoFocus aria-label="Edit comment" onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); setBody(c.body); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { store.dispatch({ type: 'comment/edit', id, body: body.trim(), now: Date.now() }, 'Edit comment'); setEditing(false); } }} />
            <div className="inline-edit__actions">
              <button className="btn btn--primary btn--sm" disabled={!body.trim()} onClick={() => { store.dispatch({ type: 'comment/edit', id, body: body.trim(), now: Date.now() }, 'Edit comment'); setEditing(false); }}>Save</button>
              <button className="btn btn--subtle btn--sm" onClick={() => { setEditing(false); setBody(c.body); }}>Cancel</button>
            </div>
          </>
        ) : <div className="comment__body">{c.body.split('\n').map((l, i) => <p key={i}>{l}</p>)}</div>}
        {mine && !editing && (
          <div className="comment__actions">
            <button className="link-btn" onClick={() => setEditing(true)}>Edit</button>
            <span aria-hidden>·</span>
            <button className="link-btn" onClick={() => { store.dispatch({ type: 'comment/delete', id }, 'Delete comment'); store.flag('Comment deleted', { action: { label: 'Undo', run: store.undo } }); }}>Delete</button>
          </div>
        )}
      </div>
    </li>
  );
}

export function IssueView({ id, neighbours, onClose, onNavigate }: { id: string; neighbours: { prev: string | null; next: string | null; pos: number; total: number }; onClose: () => void; onNavigate: (id: string) => void }) {
  const data = useData();
  const { openPicker, requestDelete } = useUI();
  const [tab, setTab] = useState<'all' | 'comments' | 'history'>('comments');
  const [detailsOpen, setDetailsOpen] = useState(true);
  const { ref, onKeyDown, closing, close } = useDialog(onClose);
  const issue = data.issues[id];

  if (!issue) {
    return (
      <div className={`backdrop ${closing ? 'is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
        <div ref={ref} className="dialog dialog--confirm" role="dialog" aria-modal="true" aria-labelledby="nf-title" onKeyDown={onKeyDown} tabIndex={-1}>
          <h2 id="nf-title">This issue doesn’t exist</h2>
          <p>It may have been deleted, possibly in another tab. If you just deleted it, undo with <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">Z</kbd>.</p>
          <div className="dialog__actions"><button className="btn btn--primary" onClick={close}>Back to project</button></div>
        </div>
      </div>
    );
  }

  const key = `${data.projectKey}-${issue.number}`;
  const assignee = memberOf(data, issue.assigneeId);
  const reporter = memberOf(data, issue.reporterId);
  const epic = data.epics.find((e) => e.id === issue.epicId);
  const due = dueState(issue.dueDate, issue.status);
  const comments = Object.values(data.comments).filter((c) => c.issueId === id).sort((a, b) => a.createdAt - b.createdAt);
  const history = data.activity.filter((a) => a.issueId === id).slice().reverse();
  const update = (patch: Record<string, unknown>, label: string, coalesce?: string) => store.dispatch({ type: 'issue/update', ids: [id], patch, now: Date.now() }, `${label} · ${key}`, coalesce);
  const pick = (field: Parameters<typeof openPicker>[0]) => (e: React.MouseEvent<HTMLElement>) => openPicker(field, [id], e.currentTarget);

  const feed: { at: number; node: React.ReactNode; key: string }[] = [];
  if (tab !== 'history') comments.forEach((c) => feed.push({ at: c.createdAt, key: c.id, node: <CommentItem key={c.id} id={c.id} data={data} /> }));
  if (tab !== 'comments') history.forEach((a) => feed.push({ at: a.at, key: a.id, node: <li key={a.id} className="history-item"><Avatar member={memberOf(data, a.actorId)} size={32} /><ActivityLine a={a} data={data} /></li> }));
  feed.sort((a, b) => (tab === 'comments' ? a.at - b.at : b.at - a.at));

  return (
    <div className={`backdrop backdrop--issue ${closing ? 'is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} className="dialog dialog--issue" role="dialog" aria-modal="true" aria-label={`${key}: ${issue.title}`} onKeyDown={onKeyDown} tabIndex={-1}>
        <header className="issue-head">
          <nav className="crumbs" aria-label="Issue path">
            {epic && <><span className="crumbs__item"><span className="epic-swatch" style={{ background: epic.color }} />{epic.name}</span><span aria-hidden>/</span></>}
            <button className="crumbs__item crumbs__btn" onClick={pick('type')} aria-label={`Issue type ${issue.type}. Change`}><TypeIcon type={issue.type} />{key}</button>
          </nav>
          <div className="push" />
          <span className="issue-head__pos">{neighbours.pos > 0 && `${neighbours.pos} of ${neighbours.total}`}</span>
          <button className="icon-btn" disabled={!neighbours.prev} onClick={() => neighbours.prev && onNavigate(neighbours.prev)} aria-label="Previous issue (K)"><Icon.ArrowUp /></button>
          <button className="icon-btn" disabled={!neighbours.next} onClick={() => neighbours.next && onNavigate(neighbours.next)} aria-label="Next issue (J)"><Icon.ArrowDown /></button>
          <button className="icon-btn" aria-label="Copy link" onClick={() => navigator.clipboard?.writeText(location.href).then(() => store.flag('Link copied to clipboard', { tone: 'success' }, 2500), () => store.flag('Couldn’t access the clipboard', { tone: 'error' }))}><Icon.Link /></button>
          <button className="icon-btn" aria-label="Delete issue" onClick={() => requestDelete([id])}><Icon.Trash /></button>
          <button className="icon-btn" aria-label="Close (Esc)" onClick={close}><Icon.Close /></button>
        </header>
        <div className="issue-body">
          <div className="issue-main">
            <InlineText className="issue-title" label="summary" value={issue.title} placeholder="Summary" onSave={(v) => update({ title: v }, 'Edit summary')}
              validate={(v) => (!v ? 'Summary can’t be empty' : v.length > TITLE_MAX ? `Keep it under ${TITLE_MAX} characters` : null)} />
            <h3 className="section-label">Description</h3>
            <InlineText multiline className="issue-desc" label="description" value={issue.description} placeholder="Add a description…" onSave={(v) => update({ description: v }, 'Edit description')} />
            <div className="activity">
              <div className="activity__head">
                <h3 className="section-label">Activity</h3>
                <div className="seg" role="tablist" aria-label="Activity filter">
                  {(['all', 'comments', 'history'] as const).map((t) => (
                    <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'is-on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
                  ))}
                </div>
              </div>
              {tab !== 'history' && <CommentBox issueId={id} data={data} />}
              <ul className="feed-list">{feed.map((f) => f.node)}</ul>
              {!feed.length && <p className="muted small feed-empty">{tab === 'comments' ? 'No comments yet. Start the conversation.' : 'No history yet.'}</p>}
            </div>
          </div>
          <aside className="issue-side">
            <div className="issue-side__top">
              <button className={`status-btn status-btn--${STATUS_BY_ID[issue.status].tone}`} onClick={pick('status')} aria-label={`Status: ${STATUS_BY_ID[issue.status].name}. Change (S)`}>
                {STATUS_BY_ID[issue.status].name}<Icon.ChevronDown />
              </button>
            </div>
            <section className="details">
              <button className="details__head" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((o) => !o)}>
                Details <Icon.ChevronDown className={detailsOpen ? '' : 'is-rot'} />
              </button>
              <div className={`details__body ${detailsOpen ? 'is-open' : ''}`}>
                <div className="details__inner">
                  <dl>
                    <div><dt>Assignee</dt><dd>
                      <button className="field-btn" onClick={pick('assignee')}><Avatar member={assignee} size={24} />{assignee?.name ?? 'Unassigned'}</button>
                      {issue.assigneeId !== data.currentUserId && <button className="link-btn link-btn--indent" onClick={(e) => { const field = e.currentTarget.previousElementSibling as HTMLElement | null; update({ assigneeId: data.currentUserId }, 'Assign to me'); field?.focus(); }}>Assign to me</button>}
                    </dd></div>
                    <div><dt>Reporter</dt><dd><span className="field-static"><Avatar member={reporter} size={24} />{reporter?.name ?? 'Former member'}</span></dd></div>
                    <div><dt>Labels</dt><dd><button className="field-btn field-btn--wrap" onClick={pick('labels')}>
                      {issue.labelIds.length ? issue.labelIds.map((l) => { const lab = data.labels.find((x) => x.id === l); return lab ? <LabelTag key={l} name={lab.name} color={lab.color} /> : null; }) : <span className="muted">None</span>}
                    </button></dd></div>
                    <div><dt>Priority</dt><dd><button className="field-btn" onClick={pick('priority')}><PriorityIcon priority={issue.priority} />{PRIORITY_BY_ID[issue.priority].name}</button></dd></div>
                    <div><dt>Story points</dt><dd><button className="field-btn" onClick={pick('points')}>{issue.points ?? <span className="muted">None</span>}</button></dd></div>
                    <div><dt>Epic</dt><dd><button className="field-btn" onClick={pick('epic')}>{epic ? <EpicTag name={epic.name} color={epic.color} /> : <span className="muted">None</span>}</button></dd></div>
                    <div><dt>Due date</dt><dd>
                      <label className={`field-btn ${due ? `due--${due}` : ''}`}>
                        <input type="date" className="date-input" value={issue.dueDate ?? ''} onChange={(e) => update({ dueDate: e.target.value || null }, 'Due date')} aria-label="Due date" />
                      </label>
                    </dd></div>
                  </dl>
                </div>
              </div>
            </section>
            <p className="issue-dates">Created {longDateTime(issue.createdAt)}<br />Updated {relTime(issue.updatedAt)}</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
