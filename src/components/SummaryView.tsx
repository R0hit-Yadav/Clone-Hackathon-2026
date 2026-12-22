import { useEffect, useState } from 'react';
import { PRIORITY_BY_ID, STATUS_BY_ID, TYPE_BY_ID } from '../domain/constants';
import type { WorkspaceData } from '../domain/types';
import { summarize } from '../store/selectors';
import { useUI } from '../ui';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { ActivityLine } from './IssueView';
import { Avatar, memberOf } from './primitives';

const STATUS_COLORS: Record<string, string> = { todo: 'var(--chart-neutral)', in_progress: 'var(--chart-blue)', in_review: 'var(--chart-purple)', done: 'var(--chart-green)' };

function Donut({ parts, total }: { parts: { key: string; value: number; color: string; label: string }[]; total: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(t); }, []);
  const r = 64, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg viewBox="0 0 160 160" className="donut" role="img" aria-label={parts.map((p) => `${p.label}: ${p.value}`).join(', ')}>
      <circle cx="80" cy="80" r={r} fill="none" stroke="var(--line)" strokeWidth="20" />
      {parts.filter((p) => p.value > 0).map((p) => {
        const len = (p.value / Math.max(total, 1)) * c;
        const el = (
          <circle key={p.key} cx="80" cy="80" r={r} fill="none" stroke={p.color} strokeWidth="20"
            strokeDasharray={`${on ? Math.max(len - 2, 0) : 0} ${c}`} strokeDashoffset={-acc} transform="rotate(-90 80 80)" className="donut__seg" />
        );
        acc += len;
        return el;
      })}
      <text x="80" y="76" textAnchor="middle" className="donut__total">{total}</text>
      <text x="80" y="96" textAnchor="middle" className="donut__label">Total issues</text>
    </svg>
  );
}

export function SummaryView({ data, onOpen }: { data: WorkspaceData; onOpen: (id: string) => void }) {
  const { dispatchUI } = useUI();
  const s = summarize(data);
  const maxPrio = Math.max(1, ...s.byPriority.map((p) => p.count));
  const maxLoad = Math.max(1, ...s.workload.map((w) => w.count));
  const recent = [...data.activity].reverse().filter((a) => data.issues[a.issueId]).slice(0, 8);
  const stats = [
    { icon: <Icon.Check />, n: s.doneLast7, label: 'completed', sub: 'in the last 7 days', tone: 'green' },
    { icon: <Icon.Edit />, n: s.updatedLast7, label: 'updated', sub: 'in the last 7 days', tone: 'blue' },
    { icon: <Icon.Plus />, n: s.createdLast7, label: 'created', sub: 'in the last 7 days', tone: 'purple' },
    { icon: <Icon.Calendar />, n: s.dueNext7, label: 'due soon', sub: 'in the next 7 days', tone: 'orange' },
  ];
  return (
    <div className="summary">
      <div className="stat-row">
        {stats.map((st) => (
          <div key={st.label} className={`stat stat--${st.tone}`}>
            <span className="stat__icon" aria-hidden>{st.icon}</span>
            <div className="stat__text"><strong>{st.n} {st.label}</strong><span>{st.sub}</span></div>
          </div>
        ))}
      </div>
      <div className="summary-grid">
        <section className="panel">
          <header><h2>Status overview</h2><p>Get a snapshot of the status of your work items.</p></header>
          <div className="status-overview">
            <Donut total={s.total} parts={s.byStatus.map((b) => ({ key: b.status, value: b.count, color: STATUS_COLORS[b.status], label: STATUS_BY_ID[b.status].name }))} />
            <ul className="legend">
              {s.byStatus.map((b) => (
                <li key={b.status}>
                  <button className="legend__btn" onClick={() => { dispatchUI({ type: 'filters', patch: { statuses: [b.status] } }); location.hash = '#/list'; }}>
                    <span className="legend__swatch" style={{ background: STATUS_COLORS[b.status] }} />{STATUS_BY_ID[b.status].name}<span className="legend__n">{b.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="panel">
          <header><h2>Recent activity</h2><p>Stay up to date with what’s happening across the project.</p></header>
          <ul className="feed">
            {recent.map((a) => (
              <li key={a.id}>
                <Avatar member={memberOf(data, a.actorId)} size={28} />
                <div>
                  <ActivityLine a={a} data={data} withIssue onOpen={onOpen} />
                </div>
              </li>
            ))}
            {!recent.length && <li className="muted">No activity yet.</li>}
          </ul>
        </section>
        <section className="panel">
          <header><h2>Priority breakdown</h2><p>A holistic view of how work is being prioritised.</p></header>
          <div className="vbars" role="img" aria-label={s.byPriority.map((p) => `${PRIORITY_BY_ID[p.priority].name}: ${p.count}`).join(', ')}>
            {s.byPriority.map((p) => (
              <div key={p.priority} className="vbar">
                <span className="vbar__n">{p.count}</span>
                <div className="vbar__track"><div className="vbar__fill grow-y" style={{ height: `${(p.count / maxPrio) * 100}%`, background: `var(--prio-${['', 'highest', 'high', 'medium', 'low', 'low'][p.priority]})` }} /></div>
                <span className="vbar__label"><PriorityIcon priority={p.priority} />{PRIORITY_BY_ID[p.priority].name}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <header><h2>Types of work</h2><p>A breakdown of work items by their types.</p></header>
          <ul className="hbars">
            {s.byType.map((t) => {
              const pct = Math.round((t.count / Math.max(s.total, 1)) * 100);
              return (
                <li key={t.type}>
                  <span className="hbars__label"><TypeIcon type={t.type} />{TYPE_BY_ID[t.type].name}</span>
                  <div className="hbars__track"><div className={`hbars__fill hbars__fill--${t.type} grow-x`} style={{ width: `${pct}%` }}><span>{pct}%</span></div></div>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="panel panel--wide">
          <header><h2>Team workload</h2><p>Open issues and story points per person.</p></header>
          <ul className="hbars hbars--people">
            {s.workload.map((w) => {
              const m = memberOf(data, w.memberId);
              return (
                <li key={w.memberId ?? 'none'}>
                  <button className="hbars__label hbars__person" onClick={() => { dispatchUI({ type: 'filters', patch: { assignees: [w.memberId ?? 'none'] } }); location.hash = '#/board'; }}>
                    <Avatar member={m} size={24} />{m?.name ?? 'Unassigned'}
                  </button>
                  <div className="hbars__track"><div className="hbars__fill hbars__fill--blue grow-x" style={{ width: `${(w.count / maxLoad) * 100}%` }}><span>{w.count}</span></div></div>
                  <span className="hbars__meta">{w.points} pts</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
