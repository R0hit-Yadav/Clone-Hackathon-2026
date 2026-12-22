import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { reduce, type NewIssue } from '../src/store/reducer';

const now = 1_900_000_000_000;
const newIssue = (over: Partial<NewIssue> = {}): NewIssue => ({
  id: 'new', type: 'task', title: 'Hello', description: '', status: 'todo', priority: 3, assigneeId: null, reporterId: 'u_rohit', labelIds: [], epicId: null, points: null, dueDate: null, ...over,
});

describe('reducer', () => {
  it('creates an issue with the next key, at the top or bottom of its column, and logs it', () => {
    const d = createSeed();
    const top = reduce(d, { type: 'issue/create', now, issue: newIssue() });
    expect(top.issues.new.number).toBe(d.nextNumber);
    expect(top.nextNumber).toBe(d.nextNumber + 1);
    const todo = Object.values(top.issues).filter((i) => i.status === 'todo');
    expect(Math.min(...todo.map((i) => i.sortOrder))).toBe(top.issues.new.sortOrder);
    expect(top.activity.at(-1)).toMatchObject({ issueId: 'new', kind: 'created' });
    const bottom = reduce(d, { type: 'issue/create', now, position: 'bottom', issue: newIssue() });
    expect(Math.max(...Object.values(bottom.issues).filter((i) => i.status === 'todo').map((i) => i.sortOrder))).toBe(bottom.issues.new.sortOrder);
  });

  it('keeps identity of untouched issues and returns the same reference on a no-op', () => {
    const d = createSeed();
    const next = reduce(d, { type: 'issue/update', ids: ['iss_001'], patch: { priority: 5 }, now });
    expect(next.issues.iss_002).toBe(d.issues.iss_002);
    expect(reduce(next, { type: 'issue/update', ids: ['iss_001'], patch: { priority: 5 }, now })).toBe(next);
  });

  it('records a history entry per changed field with from/to values', () => {
    const d = createSeed();
    const next = reduce(d, { type: 'issue/update', ids: ['iss_003'], patch: { status: 'in_progress', priority: 1 }, now });
    const entries = next.activity.filter((a) => a.at === now);
    expect(entries).toHaveLength(2);
    expect(entries.find((a) => a.field === 'status')).toMatchObject({ from: 'todo', to: 'in_progress', actorId: 'u_rohit' });
    expect(entries.find((a) => a.field === 'priority')).toMatchObject({ from: '3', to: '1' });
  });

  it('collapses rapid description edits into one history entry', () => {
    let d = createSeed();
    d = reduce(d, { type: 'issue/update', ids: ['iss_005'], patch: { description: 'a' }, now });
    d = reduce(d, { type: 'issue/update', ids: ['iss_005'], patch: { description: 'ab' }, now: now + 1000 });
    expect(d.activity.filter((a) => a.issueId === 'iss_005' && a.field === 'description')).toHaveLength(1);
  });

  it('bulk-updates many issues in one action', () => {
    const ids = ['iss_003', 'iss_004', 'iss_005'];
    const next = reduce(createSeed(), { type: 'issue/update', ids, patch: { status: 'done' }, now });
    expect(ids.every((id) => next.issues[id].status === 'done')).toBe(true);
  });

  it('toggles a label: removes when all targets have it, otherwise adds to all', () => {
    const d = createSeed();
    const removed = reduce(d, { type: 'issue/toggleLabel', ids: ['iss_001', 'iss_008'], labelId: 'l_frontend', now });
    expect(removed.issues.iss_001.labelIds).not.toContain('l_frontend');
    const added = reduce(d, { type: 'issue/toggleLabel', ids: ['iss_001', 'iss_004'], labelId: 'l_frontend', now });
    expect(added.issues.iss_004.labelIds).toContain('l_frontend');
    expect(added.issues.iss_001.labelIds.filter((l) => l === 'l_frontend')).toHaveLength(1);
  });

  it('moves between columns with fractional ordering and logs status changes only', () => {
    const d = createSeed();
    const done = Object.values(d.issues).filter((i) => i.status === 'done').sort((a, b) => a.sortOrder - b.sortOrder);
    const moved = reduce(d, { type: 'issue/move', id: 'iss_003', status: 'done', beforeId: done[1].id, now });
    expect(moved.issues.iss_003.sortOrder).toBeGreaterThan(done[0].sortOrder);
    expect(moved.issues.iss_003.sortOrder).toBeLessThan(done[1].sortOrder);
    expect(moved.activity.at(-1)).toMatchObject({ field: 'status', from: 'todo', to: 'done' });
    const reranked = reduce(d, { type: 'issue/move', id: done[1].id, status: 'done', beforeId: done[0].id, now });
    expect(reranked.activity.length).toBe(d.activity.length);
  });

  it('adds, edits and deletes comments; ignores blank comments', () => {
    let d = createSeed();
    d = reduce(d, { type: 'comment/add', comment: { id: 'c1', issueId: 'iss_002', authorId: 'u_rohit', body: 'Looks good', createdAt: now, editedAt: null } });
    expect(d.comments.c1.body).toBe('Looks good');
    expect(d.issues.iss_002.updatedAt).toBe(now);
    expect(reduce(d, { type: 'comment/add', comment: { id: 'c2', issueId: 'iss_002', authorId: 'u_rohit', body: '   ', createdAt: now, editedAt: null } })).toBe(d);
    d = reduce(d, { type: 'comment/edit', id: 'c1', body: 'Looks great', now: now + 5 });
    expect(d.comments.c1).toMatchObject({ body: 'Looks great', editedAt: now + 5 });
    d = reduce(d, { type: 'comment/delete', id: 'c1' });
    expect(d.comments.c1).toBeUndefined();
  });

  it('deleting an issue removes its comments and history', () => {
    const d = reduce(createSeed(), { type: 'issue/delete', ids: ['iss_001'] });
    expect(d.issues.iss_001).toBeUndefined();
    expect(Object.values(d.comments).some((c) => c.issueId === 'iss_001')).toBe(false);
    expect(d.activity.some((a) => a.issueId === 'iss_001')).toBe(false);
  });
});
