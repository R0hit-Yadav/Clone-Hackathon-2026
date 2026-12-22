import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';

import { Kbd } from './Kbd';

export interface PickerItem {
  id: string;
  label: string;
  icon?: ReactNode;
  hint?: string;
  shortcut?: string;
  checked?: boolean;
  group?: string;
  keywords?: string;
  /** Replaces icon+label (e.g. a status lozenge). */
  render?: ReactNode;
}

interface Props {
  title: string;
  placeholder?: string;
  items: PickerItem[];
  multi?: boolean;
  anchor?: { x: number; y: number };
  onSelect: (id: string) => void;
  onClose: () => void;
  footer?: ReactNode;
  emptyText?: string;
  wide?: boolean;
}

/**
 * Accessible combobox + listbox used by every menu (status/priority/labels…)
 * and by the command palette. Type to filter, ↑/↓ to move, ↵ to pick,
 * digit shortcuts when the filter is empty, Esc to close. Focus is restored
 * to the previously focused element on close.
 */
export function Picker({ title, placeholder, items, multi, anchor, onSelect, onClose, footer, emptyText = 'No results', wide }: Props) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => `${i.label} ${i.keywords ?? ''} ${i.group ?? ''}`.toLowerCase().includes(s));
  }, [items, q]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => { if (prev && document.contains(prev)) prev.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  // Keep anchored popovers on-screen.
  useLayoutEffect(() => {
    if (!anchor || !panelRef.current) return;
    const r = panelRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.x, window.innerWidth - r.width - 8));
    const top = anchor.y + r.height + 8 > window.innerHeight ? Math.max(8, anchor.y - r.height - 32) : anchor.y;
    setPos({ left, top });
  }, [anchor]);

  const pick = (item: PickerItem | undefined) => {
    if (!item) return;
    onSelect(item.id);
    if (!multi) onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || (e.key === 'n' && e.ctrlKey)) { e.preventDefault(); setActive((a) => (a + 1) % Math.max(filtered.length, 1)); }
    else if (e.key === 'ArrowUp' || (e.key === 'p' && e.ctrlKey)) { e.preventDefault(); setActive((a) => (a - 1 + filtered.length) % Math.max(filtered.length, 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(filtered[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
    else if (!q && /^[0-9]$/.test(e.key)) {
      const hit = items.find((i) => i.shortcut === e.key);
      if (hit) { e.preventDefault(); pick(hit); }
    }
  };

  let lastGroup: string | undefined;
  return (
    <div className={`overlay ${anchor ? 'overlay--clear' : ''}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panelRef}
        className={`picker ${anchor ? 'picker--anchored' : ''} ${wide ? 'picker--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={anchor ? { left: pos?.left ?? anchor.x, top: pos?.top ?? anchor.y, visibility: pos ? 'visible' : 'hidden' } : undefined}
        onKeyDown={onKeyDown}
      >
        <div className="picker__head">
          <Icon.Search className="picker__search-icon" />
          <input
            ref={inputRef}
            className="picker__input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder ?? `${title}…`}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={filtered[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            spellCheck={false}
          />
        </div>
        <div className="picker__list" id={listId} role="listbox" ref={listRef} aria-multiselectable={multi || undefined}>
          {filtered.length === 0 && <div className="picker__empty">{emptyText}</div>}
          {filtered.map((item, idx) => {
            const header = item.group && item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {header && <div className="picker__group" role="presentation">{header}</div>}
                <div
                  id={`${listId}-${idx}`}
                  data-index={idx}
                  role="option"
                  aria-selected={idx === active}
                  aria-checked={multi ? !!item.checked : undefined}
                  className={`picker__item ${idx === active ? 'is-active' : ''}`}
                  onMouseMove={() => setActive(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(item)}
                >
                  {multi && <span className={`checkbox ${item.checked ? 'is-on' : ''}`}>{item.checked && <Icon.Check width={12} height={12} />}</span>}
                  {item.render ? <span className="picker__label">{item.render}</span> : <>
                    {item.icon && <span className="picker__icon">{item.icon}</span>}
                    <span className="picker__label">{item.label}</span>
                  </>}
                  {item.hint && <span className="picker__hint">{item.hint}</span>}
                  {!multi && item.checked && <Icon.Check className="picker__check" />}
                  {item.shortcut && <span className="picker__shortcut">{item.shortcut.length > 1 ? <Kbd combo={item.shortcut} /> : <kbd className="kbd">{item.shortcut}</kbd>}</span>}
                </div>
              </div>
            );
          })}
        </div>
        {footer && <div className="picker__foot">{footer}</div>}
      </div>
    </div>
  );
}
