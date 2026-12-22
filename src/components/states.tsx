import type { ReactNode } from 'react';

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty" role="status">
      <div className="empty__art" aria-hidden>{icon}</div>
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </div>
  );
}

/** Skeleton rows share the real row's height token so hydration causes zero layout shift. */
export function ListSkeleton() {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading issues">
      {[0, 1].map((g) => (
        <div key={g}>
          <div className="group-head"><span className="sk sk--pill" /></div>
          {Array.from({ length: g ? 4 : 6 }, (_, i) => (
            <div className="row row--skeleton" key={i}>
              <span className="sk sk--icon" /><span className="sk sk--key" /><span className="sk sk--icon" />
              <span className="sk sk--title" style={{ width: `${30 + ((i * 37) % 40)}%` }} />
              <span className="sk sk--avatar" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
