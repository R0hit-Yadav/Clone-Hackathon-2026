import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { load, migrate, save, SCHEMA_VERSION, STORAGE_KEY, type KV } from '../src/store/persistence';

function mem(init: Record<string, string> = {}): KV & { map: Map<string, string> } {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}

describe('persistence', () => {
  it('round-trips through storage', () => {
    const kv = mem();
    const d = createSeed();
    expect(save(kv, d, 5).ok).toBe(true);
    const r = load(kv);
    expect(r.kind).toBe('restored');
    expect(r.data).toEqual(d);
  });

  it('starts fresh when empty', () => {
    expect(load(mem()).kind).toBe('fresh');
  });

  it('recovers from corrupt JSON and keeps a backup', () => {
    const kv = mem({ [STORAGE_KEY]: '{not json' });
    const r = load(kv);
    expect(r.kind).toBe('recovered');
    expect(kv.map.get(`${STORAGE_KEY}:corrupt-backup`)).toBe('{not json');
  });

  it('rejects data from a newer schema without destroying it', () => {
    const raw = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, savedAt: 1, data: {} });
    const kv = mem({ [STORAGE_KEY]: raw });
    expect(load(kv).kind).toBe('recovered');
    expect(kv.map.get(`${STORAGE_KEY}:corrupt-backup`)).toBe(raw);
  });

  it('migrates v1 payloads step by step to the current shape', () => {
    const v1 = { teamKey: 'TRK', nextNumber: 2, members: [{ id: 'm1', name: 'A', initials: 'A', color: '#000' }], labels: [], issues: { a: { id: 'a', number: 1, title: 'x', description: '', status: 'backlog', priority: 0, assigneeId: null, label: 'l_bug', createdAt: 1, updatedAt: 1 } } };
    const r = { data: migrate(1, v1) };
    const i = r.data.issues.a;
    expect(i.labelIds).toEqual(['l_bug']);
    expect(i.sortOrder).toBe(1000);
    expect(i.status).toBe('todo');
    expect(i.priority).toBe(3);
    expect(i.type).toBe('task');
    expect(r.data.projectKey).toBe('TRK');
    expect(r.data.comments).toEqual({});
  });

  it('migrates v2 payloads (canceled → done, projects → epics)', () => {
    const v2 = { teamKey: 'TRK', nextNumber: 2, members: [], labels: [], projects: [{ id: 'p1', name: 'Web', color: '#000' }], issues: { a: { id: 'a', number: 1, title: 'x', description: '', status: 'canceled', priority: 1, assigneeId: null, labelIds: [], projectId: 'p1', dueDate: null, sortOrder: 5, createdAt: 1, updatedAt: 1 } } };
    const r = { data: migrate(2, v2) };
    expect(r.data.issues.a).toMatchObject({ status: 'done', priority: 1, epicId: 'p1' });
    expect(r.data.epics[0].id).toBe('p1');
  });

  it('swaps an old demo project for the current demo and backs it up', () => {
    const old = { ...createSeed(), projectKey: 'HBR' };
    const raw = JSON.stringify({ schemaVersion: 3, savedAt: 1, data: old });
    const kv = mem({ [STORAGE_KEY]: raw });
    const r = load(kv);
    expect(r).toMatchObject({ kind: 'migrated', from: 3, refreshed: true });
    expect(r.data.projectKey).toBe('SETU');
    expect(kv.map.get(`${STORAGE_KEY}:previous-demo`)).toBe(raw);
  });

  it('keeps a real v3 workspace as it is when upgrading', () => {
    const mine = { ...createSeed(), projectKey: 'ACME' };
    const r = load(mem({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 3, savedAt: 1, data: mine }) }));
    expect(r.kind).toBe('migrated');
    expect(r.data).toEqual(mine);
  });

  it('reports quota errors instead of throwing', () => {
    const kv = mem();
    kv.setItem = () => { const e = new Error('full'); (e as Error & { name: string }).name = 'QuotaExceededError'; throw e; };
    expect(save(kv, createSeed())).toEqual({ ok: false, error: 'quota' });
  });
});
