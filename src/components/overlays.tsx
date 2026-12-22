import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMENT_MAX, DESCRIPTION_MAX, ISSUE_TYPES, POINT_SCALE, PRIORITIES, STATUSES, TITLE_MAX } from '../domain/constants';
import { uid } from '../domain/ids';
import type { IssueType, Priority, StatusId } from '../domain/types';
import { store, useData, useWorkspace } from '../store/workspaceStore';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { Kbd } from './Kbd';
import { Picker, type PickerItem } from './Picker';
import { Avatar, Lozenge } from './primitives';
import { useDialog } from '../hooks/useDialog';

void COMMENT_MAX;

/* ================= Command palette ================= */
export interface Command { id: string; label: string; group: string; shortcut?: string; icon?: React.ReactNode; run: () => void; keywords?: string }

export function CommandPalette({ commands, onOpenIssue, onClose }: { commands: Command[]; onOpenIssue: (id: string) => void; onClose: () => void }) {
  const data = useData();
  const items: PickerItem[] = useMemo(() => [
    ...commands.map((c) => ({ id: `cmd:${c.id}`, label: c.label, group: c.group, shortcut: c.shortcut, icon: c.icon, keywords: c.keywords })),
    ...Object.values(data.issues).sort((a, b) => b.updatedAt - a.updatedAt).map((i) => ({
      id: `issue:${i.id}`, label: i.title, hint: `${data.projectKey}-${i.number}`, group: 'Issues', icon: <TypeIcon type={i.type} />,
      keywords: `${data.projectKey}-${i.number} ${i.number}`,
    })),
  ], [commands, data]);
  return (
    <Picker title="Command palette" placeholder="Search issues or type a command…" items={items} wide emptyText="No matching issues or commands"
      onSelect={(id) => (id.startsWith('cmd:') ? commands.find((c) => `cmd:${c.id}` === id)?.run() : onOpenIssue(id.slice(6)))}
      onClose={onClose}
      footer={<span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> to navigate <kbd className="kbd">↵</kbd> to select <kbd className="kbd">Esc</kbd> to close</span>} />
  );
}

/* ================= Keyboard shortcuts ================= */
export const SHORTCUT_GROUPS: { title: string; items: [string, string][] }[] = [
  { title: 'Global', items: [['c', 'Create issue'], ['/', 'Search issues'], ['mod+k', 'Command palette'], ['.', 'Command palette'], ['[', 'Collapse / expand sidebar'], ['?', 'Keyboard shortcuts'], ['mod+z', 'Undo'], ['mod+shift+z', 'Redo']] },
  { title: 'Navigation', items: [['g s', 'Go to summary'], ['g b', 'Go to board'], ['g l', 'Go to list'], ['j', 'Next issue'], ['k', 'Previous issue'], ['o', 'Open issue'], ['escape', 'Close / clear']] },
  { title: 'Issue actions', items: [['i', 'Assign to me'], ['a', 'Assign…'], ['s', 'Transition status'], ['p', 'Priority'], ['l', 'Labels'], ['e', 'Epic'], ['x', 'Select issue'], ['shift+arrowright', 'Move to next status'], ['shift+arrowleft', 'Move to previous status'], ['mod+backspace', 'Delete']] },
  { title: 'Issue view', items: [['m', 'Add comment'], ['mod+enter', 'Save field / comment'], ['j', 'Next issue'], ['k', 'Previous issue']] },
];

export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  const { ref, onKeyDown, closing, close } = useDialog(onClose);
  return (
    <div className={`backdrop ${closing ? 'is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} className="dialog dialog--help" role="dialog" aria-modal="true" aria-labelledby="help-title" onKeyDown={onKeyDown} tabIndex={-1}>
        <header className="dialog__head">
          <h2 id="help-title">Keyboard shortcuts</h2>
          <button className="icon-btn" onClick={close} aria-label="Close"><Icon.Close /></button>
        </header>
        <div className="help-grid">
          {SHORTCUT_GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <dl>{g.items.map(([combo, label]) => <div className="help-row" key={combo + label}><dt>{label}</dt><dd><Kbd combo={combo} /></dd></div>)}</dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Confirm delete ================= */
export function ConfirmDelete({ ids, onConfirm, onClose }: { ids: string[]; onConfirm: () => void; onClose: () => void }) {
  const data = useData();
  const { ref, onKeyDown, closing, close } = useDialog(onClose, '[data-autofocus]');
  const issues = ids.map((id) => data.issues[id]).filter(Boolean);
  const what = issues.length === 1 ? `${data.projectKey}-${issues[0].number}` : `${issues.length} issues`;
  return (
    <div className={`backdrop ${closing ? 'is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} className="dialog dialog--confirm" role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-desc" onKeyDown={onKeyDown} tabIndex={-1}>
        <h2 id="del-title"><span className="warn-icon" aria-hidden>!</span>Delete {what}?</h2>
        <p id="del-desc">You’re about to delete {issues.length === 1 ? 'this issue' : 'these issues'} along with comments and history. You can still undo it right after.</p>
        <div className="dialog__actions">
          <button className="btn btn--subtle" onClick={close}>Cancel</button>
          <button data-autofocus className="btn btn--danger" onClick={() => { onConfirm(); close(); }}>Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ================= Flags (notifications) ================= */
export function Flags() {
  const flags = useWorkspace((s) => s.flags);
  return (
    <div className="flags" role="region" aria-label="Notifications" aria-live="polite">
      {flags.map((f) => (
        <div key={f.id} className={`flag flag--${f.tone ?? 'info'}`} role={f.tone === 'error' ? 'alert' : 'status'}>
          <span className="flag__icon" aria-hidden>{f.tone === 'success' ? <Icon.Check /> : f.tone === 'error' || f.tone === 'warning' ? '!' : 'i'}</span>
          <div className="flag__main">
            <strong>{f.title}</strong>
            {f.body && <p>{f.body}</p>}
            {f.action && <button className="flag__action" onClick={() => { f.action!.run(); store.dismiss(f.id); }}>{f.action.label}</button>}
          </div>
          <button className="icon-btn icon-btn--sm" aria-label="Dismiss" onClick={() => store.dismiss(f.id)}><Icon.Close width={14} height={14} /></button>
        </div>
      ))}
    </div>
  );
}

/* ================= Create issue ================= */
const DRAFT_KEY = 'tracklane:draft';
interface Draft { type: IssueType; title: string; description: string; status: StatusId; priority: Priority; assigneeId: string | null; labelIds: string[]; epicId: string | null; points: number | null; dueDate: string | null }

export function validateTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return 'Summary is required';
  if (t.length > TITLE_MAX) return `Summary must be ${TITLE_MAX} characters or fewer`;
  return null;
}

export function CreateIssueDialog({ initialStatus, epicId, onClose, onCreated }: { initialStatus?: StatusId; epicId: string | null; onClose: () => void; onCreated: (id: string) => void }) {
  const data = useData();
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
      if (saved && (saved.title || saved.description)) return saved;
    } catch { /* ignore */ }
    return { type: 'task', title: '', description: '', status: initialStatus ?? 'todo', priority: 3, assigneeId: null, labelIds: [], epicId, points: null, dueDate: null };
  });
  const restored = useRef(!!(draft.title || draft.description));
  const [touched, setTouched] = useState(false);
  const [another, setAnother] = useState(false);
  const [menu, setMenu] = useState<null | { field: 'type' | 'status' | 'priority' | 'assignee' | 'labels' | 'epic' | 'points'; anchor: { x: number; y: number } }>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const { ref, onKeyDown, closing, close } = useDialog<HTMLFormElement>(onClose, '#create-summary');
  const error = touched ? validateTitle(draft.title) : null;

  useEffect(() => {
    try {
      if (draft.title || draft.description) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch { /* ignore */ }
  }, [draft]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const open = (field: NonNullable<typeof menu>['field']) => (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ field, anchor: { x: r.left, y: r.bottom + 4 } });
  };

  const submit = () => {
    setTouched(true);
    if (validateTitle(draft.title)) { titleRef.current?.focus(); return; }
    const id = uid('iss');
    const key = `${data.projectKey}-${data.nextNumber}`;
    store.dispatch({ type: 'issue/create', now: Date.now(), issue: { id, ...draft, reporterId: data.currentUserId, title: draft.title.trim(), description: draft.description.trim() } }, `Create ${key}`);
    store.flag(`You’ve created “${key}” issue`, { tone: 'success', body: draft.title.trim(), action: { label: 'View issue', run: () => onCreated(id) } });
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    if (another) { setDraft((d) => ({ ...d, title: '', description: '' })); setTouched(false); titleRef.current?.focus(); }
    else close();
  };

  const assignee = data.members.find((m) => m.id === draft.assigneeId);
  const epic = data.epics.find((e) => e.id === draft.epicId);

  return (
    <div className={`backdrop ${closing ? 'is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <form ref={ref} className="dialog dialog--create" role="dialog" aria-modal="true" aria-labelledby="create-title" noValidate tabIndex={-1}
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        onKeyDown={(e) => { if (menu) return; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); return; } onKeyDown(e); }}>
        <header className="dialog__head">
          <h2 id="create-title">Create issue</h2>
          {restored.current && <span className="draft-note"><Icon.Clock width={14} /> Draft restored</span>}
          <button type="button" className="icon-btn" onClick={close} aria-label="Close (your draft is kept)"><Icon.Close /></button>
        </header>
        <div className="dialog__body">
          <p className="req-note">Required fields are marked with an asterisk <span className="req">*</span></p>
          <div className="form-row">
            <span className="form-label">Project</span>
            <div className="static-field"><span className="project-chip">{data.projectKey.slice(0, 1)}</span>{data.projectName} ({data.projectKey})</div>
          </div>
          <div className="form-row">
            <span className="form-label" id="lbl-type">Issue type <span className="req">*</span></span>
            <button type="button" className="select" aria-labelledby="lbl-type" onClick={open('type')}><TypeIcon type={draft.type} />{ISSUE_TYPES.find((t) => t.id === draft.type)?.name}<Icon.ChevronDown className="select__chev" /></button>
          </div>
          <div className="form-row">
            <span className="form-label" id="lbl-status">Status</span>
            <button type="button" className="select select--auto" aria-labelledby="lbl-status" onClick={open('status')}><Lozenge status={draft.status} /><Icon.ChevronDown className="select__chev" /></button>
            <p className="help">This is the initial status upon creation.</p>
          </div>
          <div className="form-row">
            <label className="form-label" htmlFor="create-summary">Summary <span className="req">*</span></label>
            <input id="create-summary" ref={titleRef} className={`input ${error ? 'is-invalid' : ''}`} value={draft.title} maxLength={TITLE_MAX + 50}
              onChange={(e) => set('title', e.target.value)} onBlur={() => draft.title && setTouched(true)} autoComplete="off"
              aria-invalid={!!error} aria-describedby={error ? 'create-summary-err' : undefined} />
            {error && <p className="field-error" id="create-summary-err" role="alert"><span aria-hidden>⚠</span> {error}</p>}
          </div>
          <div className="form-row">
            <label className="form-label" htmlFor="create-desc">Description</label>
            <textarea id="create-desc" className="input textarea" rows={5} value={draft.description} maxLength={DESCRIPTION_MAX}
              placeholder="Steps to reproduce, acceptance criteria, links…" onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="form-grid">
            <div className="form-row">
              <span className="form-label" id="lbl-assignee">Assignee</span>
              <button type="button" className="select" aria-labelledby="lbl-assignee" onClick={open('assignee')}><Avatar member={assignee} size={20} />{assignee?.name ?? 'Unassigned'}<Icon.ChevronDown className="select__chev" /></button>
              {draft.assigneeId !== data.currentUserId && <button type="button" className="link-btn" onClick={() => { set('assigneeId', data.currentUserId); (document.querySelector('[aria-labelledby="lbl-assignee"]') as HTMLElement | null)?.focus(); }}>Assign to me</button>}
            </div>
            <div className="form-row">
              <span className="form-label" id="lbl-priority">Priority</span>
              <button type="button" className="select" aria-labelledby="lbl-priority" onClick={open('priority')}><PriorityIcon priority={draft.priority} />{PRIORITIES.find((p) => p.id === draft.priority)?.name}<Icon.ChevronDown className="select__chev" /></button>
            </div>
            <div className="form-row">
              <span className="form-label" id="lbl-labels">Labels</span>
              <button type="button" className="select" aria-labelledby="lbl-labels" onClick={open('labels')}>
                {draft.labelIds.length ? <span className="select__tags">{draft.labelIds.map((l) => data.labels.find((x) => x.id === l)?.name).join(', ')}</span> : <span className="muted">Select labels</span>}
                <Icon.ChevronDown className="select__chev" />
              </button>
            </div>
            <div className="form-row">
              <span className="form-label" id="lbl-epic">Epic</span>
              <button type="button" className="select" aria-labelledby="lbl-epic" onClick={open('epic')}>{epic ? <><span className="epic-swatch" style={{ background: epic.color }} />{epic.name}</> : <span className="muted">None</span>}<Icon.ChevronDown className="select__chev" /></button>
            </div>
            <div className="form-row">
              <span className="form-label" id="lbl-points">Story points</span>
              <button type="button" className="select" aria-labelledby="lbl-points" onClick={open('points')}>{draft.points ?? <span className="muted">None</span>}<Icon.ChevronDown className="select__chev" /></button>
            </div>
            <div className="form-row">
              <label className="form-label" htmlFor="create-due">Due date</label>
              <input id="create-due" type="date" className="input" value={draft.dueDate ?? ''} onChange={(e) => set('dueDate', e.target.value || null)} />
            </div>
          </div>
        </div>
        <footer className="dialog__foot">
          <label className="switch"><input type="checkbox" checked={another} onChange={(e) => setAnother(e.target.checked)} /><span className="switch__track" aria-hidden /> Create another</label>
          <div className="push" />
          <button type="button" className="btn btn--subtle" onClick={() => { try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } close(); }}>Cancel</button>
          <button type="submit" className="btn btn--primary">Create</button>
        </footer>
      </form>
      {menu?.field === 'type' && <Picker title="Issue type" anchor={menu.anchor} items={ISSUE_TYPES.map((t, i) => ({ id: t.id, label: t.name, icon: <TypeIcon type={t.id} />, shortcut: String(i + 1), checked: draft.type === t.id }))} onSelect={(id) => set('type', id as IssueType)} onClose={() => setMenu(null)} />}
      {menu?.field === 'status' && <Picker title="Status" anchor={menu.anchor} items={STATUSES.map((s) => ({ id: s.id, label: s.name, render: <Lozenge status={s.id} />, shortcut: s.shortcut, checked: draft.status === s.id }))} onSelect={(id) => set('status', id as StatusId)} onClose={() => setMenu(null)} />}
      {menu?.field === 'priority' && <Picker title="Priority" anchor={menu.anchor} items={PRIORITIES.map((p) => ({ id: String(p.id), label: p.name, icon: <PriorityIcon priority={p.id} />, shortcut: p.shortcut, checked: draft.priority === p.id }))} onSelect={(id) => set('priority', Number(id) as Priority)} onClose={() => setMenu(null)} />}
      {menu?.field === 'assignee' && <Picker title="Assignee" placeholder="Search people…" anchor={menu.anchor} items={[{ id: 'none', label: 'Unassigned', icon: <Avatar member={null} size={20} /> }, ...data.members.map((m) => ({ id: m.id, label: m.id === data.currentUserId ? `${m.name} (you)` : m.name, hint: m.role, icon: <Avatar member={m} size={20} />, checked: draft.assigneeId === m.id }))]} onSelect={(id) => set('assigneeId', id === 'none' ? null : id)} onClose={() => setMenu(null)} />}
      {menu?.field === 'labels' && <Picker title="Labels" multi anchor={menu.anchor} items={data.labels.map((l) => ({ id: l.id, label: l.name, icon: <span className="tag__dot" style={{ background: l.color }} />, checked: draft.labelIds.includes(l.id) }))} onSelect={(id) => setDraft((d) => ({ ...d, labelIds: d.labelIds.includes(id) ? d.labelIds.filter((x) => x !== id) : [...d.labelIds, id] }))} onClose={() => setMenu(null)} />}
      {menu?.field === 'epic' && <Picker title="Epic" anchor={menu.anchor} items={[{ id: 'none', label: 'None', icon: <Icon.Bolt /> }, ...data.epics.map((e) => ({ id: e.id, label: e.name, icon: <span className="epic-swatch" style={{ background: e.color }} />, checked: draft.epicId === e.id }))]} onSelect={(id) => set('epicId', id === 'none' ? null : id)} onClose={() => setMenu(null)} />}
      {menu?.field === 'points' && <Picker title="Story points" anchor={menu.anchor} items={[{ id: 'none', label: 'None', shortcut: '0' }, ...POINT_SCALE.map((n) => ({ id: String(n), label: String(n), checked: draft.points === n }))]} onSelect={(id) => set('points', id === 'none' ? null : Number(id))} onClose={() => setMenu(null)} />}
    </div>
  );
}
