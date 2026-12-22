import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { EMPTY_FILTERS } from '../src/domain/types';
import { filterIssues, flatten, groupByStatus, matchScore, sortIssues, summarize } from '../src/store/selectors';

const d = createSeed();

describe('selectors', () => {
  it('exact issue key (or bare number) outranks title matches', () => {
    expect(matchScore(d.issues.iss_004, 'HBR', 'hbr-104')).toBe(1000);
    expect(matchScore(d.issues.iss_004, 'HBR', '104')).toBe(1000);
    expect(matchScore(d.issues.iss_001, 'HBR', 'apple')).toBeLessThan(1000);
  });

  it('AND-matches tokens and ignores accents', () => {
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'promo expiry' }).map((i) => i.id)).toEqual(['iss_004']);
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'promo zebra' })).toHaveLength(0);
    expect(filterIssues(d, { ...EMPTY_FILTERS, query: 'prömo' }).length).toBeGreaterThan(0);
  });

  it('combines filters including "only my issues" and unassigned', () => {
    const mine = filterIssues(d, { ...EMPTY_FILTERS, onlyMine: true });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((i) => i.assigneeId === 'u_rohit')).toBe(true);
    expect(filterIssues(d, { ...EMPTY_FILTERS, assignees: ['none'] }).every((i) => i.assigneeId === null)).toBe(true);
    const bugs = filterIssues(d, { ...EMPTY_FILTERS, types: ['bug'], priorities: [1] });
    expect(bugs.every((i) => i.type === 'bug' && i.priority === 1)).toBe(true);
  });

  it('sorts by column in both directions', () => {
    const all = Object.values(d.issues);
    expect(sortIssues(all, { key: 'priority', dir: 'asc' })[0].priority).toBe(1);
    expect(sortIssues(all, { key: 'priority', dir: 'desc' })[0].priority).toBe(5);
    const byKey = sortIssues(all, { key: 'key', dir: 'desc' });
    expect(byKey[0].number).toBeGreaterThan(byKey[1].number);
    const byAssignee = sortIssues(all, { key: 'assignee', dir: 'asc' }, d);
    expect(byAssignee.at(-1)!.assigneeId).toBeNull(); // unassigned last
  });

  it('groups by workflow order and flattens for J/K navigation', () => {
    const g = groupByStatus(Object.values(d.issues));
    expect(g.map((x) => x.status)).toEqual(['todo', 'in_progress', 'in_review', 'done']);
    expect(flatten(g)).toHaveLength(Object.keys(d.issues).length);
  });

  it('summarises the project for the dashboard', () => {
    const s = summarize(d, Date.UTC(2026, 11, 22, 12));
    expect(s.total).toBe(Object.keys(d.issues).length);
    expect(s.byStatus.reduce((a, b) => a + b.count, 0)).toBe(s.total);
    expect(s.byType.reduce((a, b) => a + b.count, 0)).toBe(s.total);
    expect(s.workload[0].count).toBeGreaterThanOrEqual(s.workload.at(-1)!.count);
  });
});
