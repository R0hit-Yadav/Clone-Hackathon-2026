import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { EMPTY_FILTERS } from '../src/domain/types';
import { filterIssues, groupByStatus, matchScore, sortIssues, visualOrder } from '../src/store/selectors';

const d = createSeed();

describe('selectors', () => {
  it('exact issue key outranks title matches', () => {
    const exact = matchScore(d.issues.iss_seed04, 'TRK', 'trk-4');
    const title = matchScore(d.issues.iss_seed01, 'TRK', 'command');
    expect(exact).toBeGreaterThan(title);
  });

  it('requires every token to match (AND search) and is accent-insensitive', () => {
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'undo coalesce' }).map((i) => i.id)).toEqual(['iss_seed03']);
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'undo zebra' })).toHaveLength(0);
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'cômmand' }).length).toBeGreaterThan(0);
  });

  it('combines filters', () => {
    const r = filterIssues(d, { ...EMPTY_FILTERS, statuses: ['done'], labels: ['l_a11y'] });
    expect(r.every((i) => i.status === 'done' && i.labelIds.includes('l_a11y'))).toBe(true);
    expect(filterIssues(d, { ...EMPTY_FILTERS, assignees: ['none'] }).every((i) => i.assigneeId === null)).toBe(true);
  });

  it('sorts by priority with "no priority" last', () => {
    const s = sortIssues(Object.values(d.issues), 'priority');
    expect(s[0].priority).toBe(1);
    expect(s[s.length - 1].priority).toBe(0);
  });

  it('groups by status in workflow order and flattens for J/K', () => {
    const g = groupByStatus(Object.values(d.issues), 'manual');
    expect(g.map((x) => x.status)).toEqual(['backlog', 'todo', 'in_progress', 'in_review', 'done', 'canceled']);
    expect(visualOrder(g)).toHaveLength(Object.keys(d.issues).length);
    expect(groupByStatus([], 'manual', true)).toHaveLength(0);
  });
});
