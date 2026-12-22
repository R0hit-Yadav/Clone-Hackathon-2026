import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { STATUS_BY_ID } from '../domain/constants';
import { uid } from '../domain/ids';
import type { Issue, IssueType, StatusId, WorkspaceData } from '../domain/types';
import { useFlip } from '../hooks/useFlip';
import type { Group } from '../store/selectors';
import { store } from '../store/workspaceStore';
import { useUI } from '../ui';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { Avatar, dueState, EpicTag, memberOf, Points, shortDate } from './primitives';

/* ---------------- Card ---------------- */
interface CardProps { issue: Issue; data: WorkspaceData; focused: boolean; selected: boolean; placeholder?: boolean; ghost?: boolean }

export const Card = memo(function Card({ issue, data, focused, selected, ghost }: CardProps) {
  const { openPicker } = useUI();
  const assignee = memberOf(data, issue.assigneeId);
  const epic = data.epics.find((e) => e.id === issue.epicId);
  const due = dueState(issue.dueDate, issue.status);
  const key = `${data.projectKey}-${issue.number}`;
  return (
    <div className={`card ${focused ? 'is-focused' : ''} ${selected ? 'is-selected' : ''} ${ghost ? 'card--ghost' : ''}`}>
      <p className="card__title">{issue.title}</p>
      {(epic || issue.dueDate) && (
        <div className="card__tags">
          {epic && <EpicTag name={epic.name} color={epic.color} />}
          {issue.dueDate && <span className={`due ${due ? `due--${due}` : ''}`} title={`Due ${issue.dueDate}`}><Icon.Calendar width={12} height={12} />{shortDate(issue.dueDate)}</span>}
        </div>
      )}
      <div className="card__foot">
        <TypeIcon type={issue.type} />
        <span className={`card__key ${issue.status === 'done' ? 'is-done' : ''}`}>{key}</span>
        <span className="push" />
        <Points value={issue.points} />
        <PriorityIcon priority={issue.priority} />
        <button className="card__assignee" data-nodrag aria-label={`Assignee: ${assignee?.name ?? 'unassigned'}. Change`}
          onClick={(e) => { e.stopPropagation(); openPicker('assignee', [issue.id], e.currentTarget); }}>
          <Avatar member={assignee} size={24} />
        </button>
      </div>
      {!ghost && (
        <button className="card__more" data-nodrag aria-label={`Actions for ${key}`}
          onClick={(e) => { e.stopPropagation(); openPicker('status', [issue.id], e.currentTarget); }}>
          <Icon.More />
        </button>
      )}
    </div>
  );
});

/* ---------------- Inline create ---------------- */
function InlineCreate({ status, epicId, onDone }: { status: StatusId; epicId: string | null; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<IssueType>('task');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const submit = () => {
    const t = title.trim();
    if (!t) { onDone(); return; }
    const d = store.data();
    store.dispatch({ type: 'issue/create', position: 'bottom', now: Date.now(), issue: {
      id: uid('iss'), type, title: t.slice(0, 255), description: '', status, priority: 3, assigneeId: null, reporterId: d.currentUserId, labelIds: [], epicId, points: null, dueDate: null,
    } }, `Create ${d.projectKey}-${d.nextNumber}`);
    setTitle('');
  };
  const types: IssueType[] = ['task', 'story', 'bug'];
  return (
    <div className="inline-create">
      <textarea ref={ref} value={title} rows={2} maxLength={255} placeholder="What needs to be done?" aria-label="New issue summary"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } if (e.key === 'Escape') { e.stopPropagation(); onDone(); } }}
        onBlur={() => { if (!title.trim()) onDone(); }} />
      <div className="inline-create__foot">
        <button type="button" className="chip-select" onMouseDown={(e) => e.preventDefault()} onClick={() => setType(types[(types.indexOf(type) + 1) % types.length])} aria-label={`Issue type: ${type}. Click to change`}>
          <TypeIcon type={type} /><Icon.ChevronDown width={12} />
        </button>
        <span className="muted small">↵ to create · Esc to cancel</span>
        <button type="button" className="icon-btn icon-btn--sm push" onMouseDown={(e) => e.preventDefault()} onClick={submit} aria-label="Create"><Icon.Check /></button>
      </div>
    </div>
  );
}

/* ---------------- Board with pointer drag & drop ---------------- */
interface Drag { id: string; w: number; h: number; ox: number; oy: number; x: number; y: number; settling?: { x: number; y: number } }
interface Drop { status: StatusId; index: number }

export function BoardView({ groups, data, epicId }: { groups: Group[]; data: WorkspaceData; epicId: string | null }) {
  const { ui, dispatchUI, openIssue } = useUI();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [creating, setCreating] = useState<StatusId | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id: string; x: number; y: number; el: HTMLElement; touch: boolean; armed: boolean; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const suppressClick = useRef(false);
  const pointer = useRef({ x: 0, y: 0 });
  const dropRef = useRef<Drop | null>(null);
  dropRef.current = drop;

  useFlip(boardRef, [groups, drop?.status, drop?.index, drag?.id], { skip: drag?.id ?? null });

  useEffect(() => {
    if (ui.focusedId) boardRef.current?.querySelector(`[data-card="${ui.focusedId}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [ui.focusedId]);

  const computeDrop = useCallback((x: number, y: number, dragId: string): Drop | null => {
    const col = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-column]');
    if (!col) return null;
    const status = col.dataset.column as StatusId;
    const cards = Array.from(col.querySelectorAll<HTMLElement>('[data-card]')).filter((c) => c.dataset.card !== dragId);
    let index = cards.length;
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) { index = i; break; }
    }
    return { status, index };
  }, []);

  // Window-level pointer tracking while a press/drag is active.
  useEffect(() => {
    let raf = 0;
    const autoScroll = () => {
      const board = boardRef.current;
      if (board && pending.current?.armed) {
        const r = board.getBoundingClientRect();
        const { x, y } = pointer.current;
        const edge = 64;
        if (x > r.right - edge) board.scrollLeft += Math.ceil((x - (r.right - edge)) / 4);
        else if (x < r.left + edge) board.scrollLeft -= Math.ceil((r.left + edge - x) / 4);
        const body = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('.column__body');
        if (body) {
          const br = body.getBoundingClientRect();
          if (y > br.bottom - 48) body.scrollTop += 8; else if (y < br.top + 48) body.scrollTop -= 8;
        }
      }
      raf = requestAnimationFrame(autoScroll);
    };
    raf = requestAnimationFrame(autoScroll);

    const start = (p: NonNullable<typeof pending.current>, x: number, y: number) => {
      const r = p.el.getBoundingClientRect();
      p.armed = true;
      document.body.classList.add('is-dragging');
      setDrag({ id: p.id, w: r.width, h: r.height, ox: p.x - r.left, oy: p.y - r.top, x, y });
      const i = store.data().issues[p.id];
      if (i) setDrop({ status: i.status, index: Array.from(p.el.closest('[data-column]')!.querySelectorAll('[data-card]')).findIndex((c) => (c as HTMLElement).dataset.card === p.id) });
      navigator.vibrate?.(8);
    };
    const onMove = (e: PointerEvent) => {
      const p = pending.current;
      if (!p) return;
      pointer.current = { x: e.clientX, y: e.clientY };
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (!p.armed) {
        if (p.touch) { if (dist > 8) { clearTimeout(p.timer); pending.current = null; } return; }
        if (dist < 5) return;
        start(p, e.clientX, e.clientY);
      }
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : d));
      const next = computeDrop(e.clientX, e.clientY, p.id);
      if (next && (next.status !== dropRef.current?.status || next.index !== dropRef.current?.index)) setDrop(next);
    };
    const finish = (commit: boolean) => {
      const p = pending.current;
      pending.current = null;
      if (p?.timer) clearTimeout(p.timer);
      document.body.classList.remove('is-dragging');
      if (!p?.armed) return;
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 0);
      const d = dropRef.current;
      const placeholder = boardRef.current?.querySelector<HTMLElement>('.card-placeholder');
      const target = placeholder?.getBoundingClientRect();
      const doCommit = () => {
        if (commit && d) {
          const data = store.data();
          const col = Object.values(data.issues).filter((i) => i.status === d.status && i.id !== p.id).sort((a, b) => a.sortOrder - b.sortOrder);
          const issue = data.issues[p.id];
          const beforeId = col[d.index]?.id ?? null;
          store.dispatch({ type: 'issue/move', id: p.id, status: d.status, beforeId, now: Date.now() },
            issue.status === d.status ? `Rank ${data.projectKey}-${issue.number}` : `${data.projectKey}-${issue.number} → ${STATUS_BY_ID[d.status].name}`);
        }
        setDrag(null); setDrop(null);
      };
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (commit && target && !reduced) {
        setDrag((cur) => (cur ? { ...cur, settling: { x: target.left, y: target.top } } : cur));
        setTimeout(doCommit, 170);
      } else doCommit();
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && pending.current?.armed) { e.stopPropagation(); e.preventDefault(); finish(false); } };
    const onTouchMove = (e: TouchEvent) => { if (pending.current?.armed) e.preventDefault(); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [computeDrop]);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-nodrag]')) return;
    const touch = e.pointerType === 'touch';
    const p = { id, x: e.clientX, y: e.clientY, el: e.currentTarget, touch, armed: false } as NonNullable<typeof pending.current>;
    pending.current = p;
    pointer.current = { x: e.clientX, y: e.clientY };
    if (touch) {
      // Long-press to pick up on touch, so normal swipes still scroll the board.
      p.timer = setTimeout(() => {
        if (pending.current !== p) return;
        const r = p.el.getBoundingClientRect();
        p.armed = true;
        document.body.classList.add('is-dragging');
        setDrag({ id, w: r.width, h: r.height, ox: p.x - r.left, oy: p.y - r.top, x: p.x, y: p.y });
        setDrop(computeDrop(p.x, p.y, id));
        navigator.vibrate?.(12);
      }, 280);
    }
  };

  const dragIssue = drag ? data.issues[drag.id] : null;

  return (
    <div className="board" ref={boardRef}>
      {groups.map((g) => {
        const meta = STATUS_BY_ID[g.status];
        const cards = g.issues.filter((i) => i.id !== drag?.id);
        const phIndex = drag && drop?.status === g.status ? Math.min(drop.index, cards.length) : -1;
        const total = g.issues.length;
        const pts = g.issues.reduce((s, i) => s + (i.points ?? 0), 0);
        return (
          <section key={g.status} className={`column ${drop?.status === g.status && drag ? 'is-target' : ''}`} data-column={g.status} aria-label={`${meta.name}, ${total} issues`}>
            <header className="column__head">
              <h2>{meta.name} <span className="column__count">{total}</span></h2>
              {g.status === 'done' && <Icon.Check className="column__done" />}
              {pts > 0 && <span className="column__points" title={`${pts} story points`}>{pts} pts</span>}
            </header>
            <div className="column__body">
              {cards.map((issue, idx) => (
                <div key={issue.id} className="card-slot">
                  {idx === phIndex && <div className="card-placeholder" style={{ height: drag!.h }} />}
                  <div data-card={issue.id} data-flip-id={issue.id} role="button" tabIndex={-1}
                    aria-label={`${data.projectKey}-${issue.number}: ${issue.title}`}
                    onPointerDown={(e) => onPointerDown(e, issue.id)}
                    onMouseEnter={() => !drag && dispatchUI({ type: 'focus', id: issue.id })}
                    onClick={(e) => {
                      if (suppressClick.current) return;
                      if (e.shiftKey || e.metaKey || e.ctrlKey) dispatchUI({ type: 'select/toggle', id: issue.id });
                      else openIssue(issue.id);
                    }}>
                    <Card issue={issue} data={data} focused={ui.focusedId === issue.id} selected={ui.selected.includes(issue.id)} />
                  </div>
                </div>
              ))}
              {phIndex === cards.length && <div className="card-placeholder" style={{ height: drag!.h }} />}
              {total === 0 && !drag && creating !== g.status && <div className="column__empty">No issues</div>}
              {creating === g.status
                ? <InlineCreate status={g.status} epicId={epicId} onDone={() => setCreating(null)} />
                : <button className="column__create" onClick={() => setCreating(g.status)}><Icon.Plus /> Create issue</button>}
            </div>
          </section>
        );
      })}
      {drag && dragIssue && (
        <div className={`drag-layer ${drag.settling ? 'is-settling' : ''}`} aria-hidden
          style={{ width: drag.w, transform: drag.settling ? `translate(${drag.settling.x}px, ${drag.settling.y}px)` : `translate(${drag.x - drag.ox}px, ${drag.y - drag.oy}px) rotate(2.5deg)` }}>
          <Card issue={dragIssue} data={data} focused={false} selected={false} ghost />
        </div>
      )}
    </div>
  );
}
