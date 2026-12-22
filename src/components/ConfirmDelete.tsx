import { useEffect, useRef } from 'react';
import { useData } from '../store/workspaceStore';

export function ConfirmDelete({ ids, onConfirm, onClose }: { ids: string[]; onConfirm: () => void; onClose: () => void }) {
  const data = useData();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const issues = ids.map((id) => data.issues[id]).filter(Boolean);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <div className="modal modal--confirm" role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-desc">
        <h2 id="del-title">Delete {issues.length === 1 ? `${data.teamKey}-${issues[0].number}` : `${issues.length} issues`}?</h2>
        <p id="del-desc" className="muted">You can undo this with <kbd className="kbd">⌘/Ctrl</kbd><kbd className="kbd">Z</kbd> or the toast that follows.</p>
        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button ref={ref} className="btn btn--danger" onClick={() => { onConfirm(); onClose(); }}>Delete</button>
        </div>
      </div>
    </div>
  );
}
