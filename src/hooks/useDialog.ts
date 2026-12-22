import { useCallback, useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Modal dialog behaviour: initial focus, Tab focus-trap, Esc to close,
 * exit animation before unmount, and focus restoration to the opener.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void, initialFocus?: string) {
  const ref = useRef<T>(null);
  const [closing, setClosing] = useState(false);
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const target = (initialFocus && el?.querySelector<HTMLElement>(initialFocus)) || el;
    target?.focus({ preventScroll: true });
    document.body.classList.add('has-dialog');
    return () => {
      document.body.classList.remove('has-dialog');
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => {
    if (reduced) { onClose(); return; }
    setClosing(true);
    setTimeout(onClose, 140);
  }, [onClose, reduced]);

  // Fallback: if focus fell back to <body> (e.g. the focused control unmounted), Esc still closes the top dialog.
  useEffect(() => {
    const onWinKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const a = document.activeElement;
      if (a && a !== document.body) return;
      if (document.querySelector('.picker')) return;
      const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"]');
      if (dialogs[dialogs.length - 1] !== ref.current) return;
      e.preventDefault();
      close();
    };
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [close]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab' || !ref.current) return;
    const nodes = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }, [close]);

  return { ref, onKeyDown, closing, close };
}
