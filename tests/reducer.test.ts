import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { reduce } from '../src/store/reducer';

const base = () => createSeed();
const now = 1_800_000_000_000;

describe('reducer', () => {
  it('creates an issue at the top of its column with the next number', () => {
    const d = base();
    const next = reduce(d, { type: 'issue/create', now, issue: { id: 'new', title: 'Hello', description: '', status: 'todo', priority: 2, assigneeId: null, labelIds: [], projectId: null, dueDate: null } });
    expect(next.issues.new.number).toBe(d.nextNumber);
    expect(next.nextNumber).toBe(d.nextNumber + 1);
    const todo = Object.values(next.issues).filter((i) => i.status === 'todo');
    expect(Math.min(...todo.map((i) => i.sortOrder))).toBe(next.issues.new.sortOrder);
  });

  it('keeps identity of untouched issues (structural sharing) and returns same ref on no-op', () => {
    const d = base();
    const id = Object.keys(d.issues)[0];
    const other = Object.keys(d.issues)[1];
    const next = reduce(d, { type: 'issue/update', ids: [id], patch: { priority: 4 }, now });
    expect(next.issues[other]).toBe(d.issues[other]);
    expect(reduce(next, { type: 'issue/update', ids: [id], patch: { priority: 4 }, now })).toBe(next);
  });

  it('bulk-updates many issues in one action', () => {
    const d = base();
    const ids = Object.keys(d.issues).slice(0, 5);
    const next = reduce(d, { type: 'issue/update', ids, patch: { status: 'done' }, now });
    expect(ids.every((id) => next.issues[id].status === 'done')).toBe(true);
  });

  it('toggles a label: adds to all unless every target already has it', () => {
    const d = base();
    const ids = ['iss_seed01', 'iss_seed05']; // 01 has l_bug, 05 has l_bug too
    const removed = reduce(d, { type: 'issue/toggleLabel', ids, labelId: 'l_bug', now });
    expect(ids.every((id) => !removed.issues[id].labelIds.includes('l_bug'))).toBe(true);
    const added = reduce(d, { type: 'issue/toggleLabel', ids: ['iss_seed01', 'iss_seed02'], labelId: 'l_bug', now });
    expect(added.issues.iss_seed02.labelIds).toContain('l_bug');
    expect(added.issues.iss_seed01.labelIds.filter((l) => l === 'l_bug')).toHaveLength(1);
  });

  it('moves between columns and between neighbours with fractional ordering', () => {
    const d = base();
    const done = Object.values(d.issues).filter((i) => i.status === 'done').sort((a, b) => a.sortOrder - b.sortOrder);
    const next = reduce(d, { type: 'issue/move', id: 'iss_seed01', status: 'done', beforeId: done[1].id, now });
    const moved = next.issues.iss_seed01;
    expect(moved.status).toBe('done');
    expect(moved.sortOrder).toBeGreaterThan(done[0].sortOrder);
    expect(moved.sortOrder).toBeLessThan(done[1].sortOrder);
  });

  it('deletes and restores', () => {
    const d = base();
    const victim = d.issues.iss_seed03;
    const del = reduce(d, { type: 'issue/delete', ids: [victim.id] });
    expect(del.issues[victim.id]).toBeUndefined();
    const back = reduce(del, { type: 'issue/restore', issues: [victim] });
    expect(back.issues[victim.id]).toEqual(victim);
  });
});
