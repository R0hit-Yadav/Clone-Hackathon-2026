import { useEffect, useRef } from 'react';

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function isTypingTarget(el: EventTarget | null): boolean {
  const t = el as HTMLElement | null;
  if (!t) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

export interface Hotkey {
  /** e.g. "c", "mod+k", "shift+arrowleft", "g l" (sequence), "?" */
  combo: string;
  run: (e: KeyboardEvent) => void;
  /** Fire even when focus is in an input (used for mod+k, escape, mod+enter). */
  allowInInput?: boolean;
  when?: () => boolean;
}

function matches(part: string, e: KeyboardEvent): boolean {
  const keys = part.split('+');
  const key = keys.pop()!;
  const want = { mod: false, shift: false, alt: false };
  for (const m of keys) want[m as keyof typeof want] = true;
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (want.mod !== mod || want.alt !== e.altKey) return false;
  const k = e.key.toLowerCase();
  // Symbols like "?" already imply shift — don't require it to be declared.
  if (key.length === 1 && !/[a-z0-9]/.test(key)) return k === key;
  if (want.shift !== e.shiftKey) return false;
  return k === key;
}

/**
 * Global keyboard map with two-key sequences (e.g. "g b"). Latest handlers are
 * read through a ref so callers can pass inline closures without re-binding.
 */
export function useHotkeys(hotkeys: Hotkey[]) {
  const ref = useRef(hotkeys);
  ref.current = hotkeys;
  useEffect(() => {
    let pending: string | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const typing = isTypingTarget(e.target);
      for (const hk of ref.current) {
        if (typing && !hk.allowInInput) continue;
        if (hk.when && !hk.when()) continue;
        const parts = hk.combo.split(' ');
        if (parts.length === 2) {
          if (pending === parts[0] && matches(parts[1], e)) {
            pending = null; e.preventDefault(); hk.run(e); return;
          }
          continue;
        }
        if (!pending && matches(hk.combo, e)) { e.preventDefault(); hk.run(e); return; }
      }
      // Arm a sequence prefix (only plain letters).
      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && ref.current.some((h) => h.combo.startsWith(`${e.key.toLowerCase()} `))) {
        pending = e.key.toLowerCase();
        clearTimeout(timer);
        timer = setTimeout(() => { pending = null; }, 900);
      } else pending = null;
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer); };
  }, []);
}

export const fmtCombo = (combo: string) =>
  combo.split(' ').map((p) => p.split('+').map((k) => ({
    mod: isMac ? '⌘' : 'Ctrl', shift: '⇧', alt: isMac ? '⌥' : 'Alt', enter: '↵', escape: 'Esc',
    arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', backspace: '⌫', delete: 'Del',
  } as Record<string, string>)[k] ?? k.toUpperCase())).flat();
