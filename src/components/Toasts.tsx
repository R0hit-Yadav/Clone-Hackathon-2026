import { store, useWorkspace } from '../store/workspaceStore';
import { Icon } from './icons';

export function Toasts() {
  const toasts = useWorkspace((s) => s.toasts);
  return (
    <div className="toasts" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.tone ?? 'info'}`} role={t.tone === 'error' ? 'alert' : 'status'}>
          <span>{t.message}</span>
          {t.action && <button className="toast__action" onClick={() => { t.action!.run(); store.dismiss(t.id); }}>{t.action.label}</button>}
          <button className="icon-btn icon-btn--sm" aria-label="Dismiss" onClick={() => store.dismiss(t.id)}><Icon.Close width={12} height={12} /></button>
        </div>
      ))}
    </div>
  );
}
