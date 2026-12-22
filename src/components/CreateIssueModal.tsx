import { useEffect, useRef, useState } from 'react';
import { DESCRIPTION_MAX, PRIORITY_BY_ID, STATUS_BY_ID, TITLE_MAX } from '../domain/constants';
import { uid } from '../domain/ids';
import type { Priority, StatusId } from '../domain/types';
import { store, useData } from '../store/workspaceStore';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { Kbd } from './Kbd';
import { Picker } from './Picker';
import { PRIORITIES, STATUSES } from '../domain/constants';

const DRAFT_KEY = 'tracklane:draft';
interface Draft { title: string; description: string; status: StatusId; priority: Priority; assigneeId: string | null; labelIds: string[]; projectId: string | null; dueDate: string | null }

export function validateTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return 'Give the issue a title.';
  if (t.length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters (${t.length}).`;
  return null;
}

/** New-issue composer: inline validation, draft survives reloads, ⌘↵ to save, "create more" mode. */
export function CreateIssueModal({ initialStatus, projectId, onClose, onCreated }: { initialStatus?: StatusId; projectId: string | null; onClose: () => void; onCreated: (id: string) => void }) {
  const data = useData();
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
      if (saved && (saved.title || saved.description)) return saved;
    } catch { /* ignore */ }
    return { title: '', description: '', status: initialStatus ?? 'todo', priority: 0, assigneeId: null, labelIds: [], projectId, dueDate: null };
  });
  const [touched, setTouched] = useState(false);
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState<null | 'status' | 'priority' | 'assignee' | 'labels' | 'project'>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const error = touched ? validateTitle(draft.title) : null;
  const restored = useRef(!!draft.title || !!draft.description);

  useEffect(() => { titleRef.current?.focus(); }, []);
  useEffect(() => {
    try {
      if (draft.title || draft.description) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch { /* ignore */ }
  }, [draft]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = () => {
    setTouched(true);
    if (validateTitle(draft.title)) { titleRef.current?.focus(); return; }
    const id = uid('iss');
    store.dispatch({ type: 'issue/create', now: Date.now(), issue: { id, ...draft, title: draft.title.trim(), description: draft.description.trim() } }, `Create ${data.teamKey}-${data.nextNumber}`);
    store.toast(`Created ${data.teamKey}-${data.nextNumber}`, { tone: 'success', action: { label: 'Open', run: () => onCreated(id) } });
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    if (more) {
      setDraft((d) => ({ ...d, title: '', description: '' }));
      setTouched(false);
      titleRef.current?.focus();
    } else onClose();
  };

  const discard = () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } onClose(); };
  const assignee = data.members.find((m) => m.id === draft.assigneeId);
  const project = data.projects.find((p) => p.id === draft.projectId);

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => {
        if (menu) return;
        if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
      }}>
      <form className="modal modal--create" role="dialog" aria-modal="true" aria-labelledby="create-title" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        <header className="modal__head">
          <h2 id="create-title"><span className="chip chip--team">{data.teamKey}</span> New issue</h2>
          {restored.current && <span className="muted small">Draft restored</span>}
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close (draft is kept)"><Icon.Close /></button>
        </header>
        <div className="modal__body">
          <label className="sr-only" htmlFor="new-title">Issue title</label>
          <input id="new-title" ref={titleRef} className={`title-input ${error ? 'has-error' : ''}`} placeholder="Issue title" value={draft.title}
            maxLength={TITLE_MAX + 20} onChange={(e) => set('title', e.target.value)} onBlur={() => draft.title && setTouched(true)}
            aria-invalid={!!error} aria-describedby={error ? 'title-error' : undefined} autoComplete="off" />
          {error && <p className="field-error" id="title-error" role="alert">{error}</p>}
          <label className="sr-only" htmlFor="new-desc">Description</label>
          <textarea id="new-desc" className="desc-input" placeholder="Add description…" value={draft.description} rows={5}
            maxLength={DESCRIPTION_MAX} onChange={(e) => set('description', e.target.value)} />
          <div className="char-count" aria-live="polite">{draft.description.length > DESCRIPTION_MAX * 0.8 ? `${draft.description.length}/${DESCRIPTION_MAX}` : ''}</div>
          <div className="prop-chips">
            <button type="button" className="chip-btn" onClick={() => setMenu('status')}><StatusIcon status={draft.status} />{STATUS_BY_ID[draft.status].name}</button>
            <button type="button" className="chip-btn" onClick={() => setMenu('priority')}><PriorityIcon priority={draft.priority} />{PRIORITY_BY_ID[draft.priority].name}</button>
            <button type="button" className="chip-btn" onClick={() => setMenu('assignee')}><Avatar member={assignee} size={16} />{assignee?.name ?? 'Assignee'}</button>
            <button type="button" className="chip-btn" onClick={() => setMenu('labels')}><Icon.Tag />{draft.labelIds.length ? draft.labelIds.map((l) => data.labels.find((x) => x.id === l)?.name).join(', ') : 'Labels'}</button>
            <button type="button" className="chip-btn" onClick={() => setMenu('project')}>{project ? <span className="dot dot--square" style={{ background: project.color }} /> : <Icon.Folder />}{project?.name ?? 'Project'}</button>
            <label className="chip-btn chip-btn--date"><Icon.Calendar /><span className="sr-only">Due date</span>
              <input type="date" value={draft.dueDate ?? ''} onChange={(e) => set('dueDate', e.target.value || null)} />
            </label>
          </div>
        </div>
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={discard}>Discard draft</button>
          <label className="toggle"><input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} /> Create more</label>
          <button type="submit" className="btn btn--primary">Create issue <Kbd combo="mod+enter" /></button>
        </footer>
      </form>
      {menu === 'status' && <Picker title="Status" items={STATUSES.map((s) => ({ id: s.id, label: s.name, icon: <StatusIcon status={s.id} />, shortcut: s.shortcut, checked: draft.status === s.id }))} onSelect={(id) => set('status', id as StatusId)} onClose={() => setMenu(null)} />}
      {menu === 'priority' && <Picker title="Priority" items={PRIORITIES.map((p) => ({ id: String(p.id), label: p.name, icon: <PriorityIcon priority={p.id} />, shortcut: p.shortcut, checked: draft.priority === p.id }))} onSelect={(id) => set('priority', Number(id) as Priority)} onClose={() => setMenu(null)} />}
      {menu === 'assignee' && <Picker title="Assignee" items={[{ id: 'none', label: 'No assignee', icon: <Avatar member={null} />, shortcut: '0' }, ...data.members.map((m, i) => ({ id: m.id, label: m.name, icon: <Avatar member={m} />, shortcut: String(i + 1), checked: draft.assigneeId === m.id }))]} onSelect={(id) => set('assigneeId', id === 'none' ? null : id)} onClose={() => setMenu(null)} />}
      {menu === 'labels' && <Picker title="Labels" multi items={data.labels.map((l) => ({ id: l.id, label: l.name, icon: <span className="dot" style={{ background: l.color }} />, checked: draft.labelIds.includes(l.id) }))} onSelect={(id) => setDraft((d) => ({ ...d, labelIds: d.labelIds.includes(id) ? d.labelIds.filter((x) => x !== id) : [...d.labelIds, id] }))} onClose={() => setMenu(null)} />}
      {menu === 'project' && <Picker title="Project" items={[{ id: 'none', label: 'No project', icon: <Icon.Folder /> }, ...data.projects.map((p) => ({ id: p.id, label: p.name, icon: <span className="dot dot--square" style={{ background: p.color }} />, checked: draft.projectId === p.id }))]} onSelect={(id) => set('projectId', id === 'none' ? null : id)} onClose={() => setMenu(null)} />}
    </div>
  );
}
