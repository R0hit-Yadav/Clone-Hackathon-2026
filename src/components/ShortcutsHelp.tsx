import { useEffect, useRef } from 'react';
import { Icon } from './icons';
import { Kbd } from './Kbd';

export const SHORTCUT_GROUPS: { title: string; items: [string, string][] }[] = [
  { title: 'General', items: [['mod+k', 'Command palette'], ['c', 'Create issue'], ['/', 'Search'], ['?', 'Keyboard shortcuts'], ['mod+z', 'Undo'], ['mod+shift+z', 'Redo'], ['escape', 'Close / clear selection']] },
  { title: 'Navigation', items: [['g l', 'Go to list view'], ['g b', 'Go to board view'], ['j', 'Next issue'], ['k', 'Previous issue'], ['enter', 'Open focused issue']] },
  { title: 'Issue actions', items: [['s', 'Change status'], ['p', 'Set priority'], ['a', 'Assign'], ['l', 'Labels'], ['shift+p', 'Move to project'], ['x', 'Select / deselect'], ['mod+a', 'Select all visible'], ['shift+arrowleft', 'Move to previous status'], ['shift+arrowright', 'Move to next status'], ['mod+backspace', 'Delete']] },
  { title: 'Inside the editor', items: [['mod+enter', 'Save new issue'], ['escape', 'Close panel']] },
];

export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <div className="modal modal--help" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <header className="modal__head">
          <h2 id="help-title"><Icon.Keyboard /> Keyboard shortcuts</h2>
          <button ref={ref} className="icon-btn" onClick={onClose} aria-label="Close"><Icon.Close /></button>
        </header>
        <div className="help-grid">
          {SHORTCUT_GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <dl>
                {g.items.map(([combo, label]) => (
                  <div className="help-row" key={combo + label}><dt>{label}</dt><dd><Kbd combo={combo} /></dd></div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
