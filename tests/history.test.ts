import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { commit, COALESCE_MS, HISTORY_LIMIT, initHistory, redo, undo } from '../src/store/history';
import { reduce } from '../src/store/reducer';

const edit = (d: ReturnType<typeof createSeed>, title: string) => reduce(d, { type: 'issue/update', ids: ['iss_seed01'], patch: { title }, now: 1 });

describe('history', () => {
  it('undoes and redoes', () => {
    let h = initHistory(createSeed());
    const original = h.present;
    h = commit(h, edit(h.present, 'A'), 'edit', 0);
    expect(h.present.issues.iss_seed01.title).toBe('A');
    const u = undo(h);
    expect(u.history.present).toBe(original);
    expect(redo(u.history).history.present.issues.iss_seed01.title).toBe('A');
  });

  it('coalesces edits with the same key inside the window', () => {
    let h = initHistory(createSeed());
    h = commit(h, edit(h.present, 'A'), 'title', 0, 'title:1');
    h = commit(h, edit(h.present, 'AB'), 'title', 300, 'title:1');
    h = commit(h, edit(h.present, 'ABC'), 'title', 600, 'title:1');
    expect(h.past).toHaveLength(1);
    h = commit(h, edit(h.present, 'ABCD'), 'title', 600 + COALESCE_MS + 1, 'title:1');
    expect(h.past).toHaveLength(2);
  });

  it('a new commit clears the redo stack', () => {
    let h = initHistory(createSeed());
    h = commit(h, edit(h.present, 'A'), 'e', 0);
    h = undo(h).history;
    expect(h.future).toHaveLength(1);
    h = commit(h, edit(h.present, 'B'), 'e', 10);
    expect(h.future).toHaveLength(0);
  });

  it('caps history length', () => {
    let h = initHistory(createSeed());
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) h = commit(h, edit(h.present, `t${i}`), 'e', i * 10_000);
    expect(h.past.length).toBe(HISTORY_LIMIT);
  });

  it('reports nothing to undo on empty history', () => {
    expect(undo(initHistory(createSeed())).label).toBeNull();
  });
});
