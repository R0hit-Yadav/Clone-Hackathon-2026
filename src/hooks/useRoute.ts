import { useCallback, useEffect, useState } from 'react';
import type { ViewMode } from '../domain/types';

export interface Route { view: ViewMode; issue: string | null; epic: string | null }

/** Hash routing keeps deep links working on static hosting (GitHub Pages). */
export function parseHash(hash: string): Route {
  const [path, qs = ''] = hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(qs);
  const view: ViewMode = path === 'list' ? 'list' : path === 'summary' ? 'summary' : 'board';
  return { view, issue: params.get('issue'), epic: params.get('epic') };
}

export function toHash(r: Route): string {
  const p = new URLSearchParams();
  if (r.epic) p.set('epic', r.epic);
  if (r.issue) p.set('issue', r.issue);
  const qs = p.toString();
  return `#/${r.view}${qs ? `?${qs}` : ''}`;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const navigate = useCallback((patch: Partial<Route>, replace = false) => {
    const next = toHash({ ...parseHash(location.hash), ...patch });
    if (next === location.hash) return;
    if (replace) history.replaceState(null, '', next); else history.pushState(null, '', next);
    setRoute(parseHash(next));
  }, []);
  return { route, navigate };
}
