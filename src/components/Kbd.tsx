import { fmtCombo } from '../hooks/useHotkeys';

export function Kbd({ combo }: { combo: string }) {
  return <span className="kbd-group">{fmtCombo(combo).map((k, i) => <kbd key={i} className="kbd">{k}</kbd>)}</span>;
}
