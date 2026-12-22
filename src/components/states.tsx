import type { ReactNode } from 'react';
import type { ViewMode } from '../domain/types';

/** Simple line illustration, drawn for this app. */
function EmptyArt({ kind }: { kind: 'search' | 'board' }) {
  return (
    <svg width="148" height="104" viewBox="0 0 148 104" fill="none" aria-hidden className="empty__art">
      <rect x="10" y="14" width="40" height="76" rx="6" fill="var(--surface-sunken)" />
      <rect x="54" y="14" width="40" height="76" rx="6" fill="var(--surface-sunken)" />
      <rect x="98" y="14" width="40" height="76" rx="6" fill="var(--surface-sunken)" />
      <rect x="15" y="22" width="30" height="16" rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="59" y="22" width="30" height="16" rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="15" y="42" width="30" height="16" rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
      {kind === 'search' ? (
        <g transform="translate(86 46)"><circle cx="18" cy="18" r="14" fill="var(--surface)" stroke="var(--brand)" strokeWidth="3" /><path d="m28 28 12 12" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" /></g>
      ) : (
        <g transform="translate(103 40)"><rect width="30" height="16" rx="3" fill="var(--surface)" stroke="var(--brand)" strokeWidth="1.5" strokeDasharray="3 3" /><path d="M15 4v8M11 8h8" stroke="var(--brand)" strokeWidth="1.6" strokeLinecap="round" /></g>
      )}
    </svg>
  );
}

export function EmptyState({ kind, title, body, action }: { kind: 'search' | 'board'; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty" role="status">
      <EmptyArt kind={kind} />
      <h2>{title}</h2>
      <p>{body}</p>
      {action && <div className="empty__actions">{action}</div>}
    </div>
  );
}

/** Skeletons mirror real geometry (card height, row height) → no layout shift on hydrate. */
export function ViewSkeleton({ view }: { view: ViewMode }) {
  if (view === 'list') {
    return (
      <div className="table-wrap" aria-busy="true" aria-label="Loading issues">
        <div className="sk-table">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="sk-row"><span className="sk sk--sq" /><span className="sk sk--key" /><span className="sk" style={{ width: `${28 + ((i * 29) % 34)}%` }} /><span className="sk sk--pill" /><span className="sk sk--circle" /></div>
          ))}
        </div>
      </div>
    );
  }
  if (view === 'summary') {
    return (
      <div className="summary" aria-busy="true" aria-label="Loading summary">
        <div className="stat-row">{[0, 1, 2, 3].map((i) => <div key={i} className="stat"><span className="sk sk--circle sk--lg" /><div style={{ flex: 1 }}><span className="sk" style={{ width: '60%' }} /><span className="sk" style={{ width: '40%', marginTop: 8 }} /></div></div>)}</div>
        <div className="summary-grid">{[0, 1, 2, 3].map((i) => <div key={i} className="panel"><span className="sk" style={{ width: '40%', height: 16 }} /><span className="sk sk--block" /></div>)}</div>
      </div>
    );
  }
  return (
    <div className="board" aria-busy="true" aria-label="Loading board">
      {[5, 3, 4, 3].map((n, c) => (
        <section key={c} className="column">
          <header className="column__head"><span className="sk" style={{ width: 90 }} /></header>
          <div className="column__body">
            {Array.from({ length: n }, (_, i) => (
              <div key={i} className="card card--sk"><span className="sk" style={{ width: '90%' }} /><span className="sk" style={{ width: `${45 + ((i * 23) % 40)}%` }} /><div className="card__foot"><span className="sk sk--sq" /><span className="sk sk--key" /><span className="push" /><span className="sk sk--circle" /></div></div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
