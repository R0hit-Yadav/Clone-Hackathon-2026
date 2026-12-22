import { describe, expect, it } from 'vitest';
import { createSeed } from '../src/domain/seed';
import { load, save, SCHEMA_VERSION, STORAGE_KEY, type KV } from '../src/store/persistence';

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

  it('migrates v1 payloads (single label, no projects)', () => {
    const v1 = { teamKey: 'TRK', nextNumber: 2, members: [], labels: [], issues: { a: { id: 'a', number: 1, title: 'x', description: '', status: 'todo', priority: 0, assigneeId: null, label: 'l_bug', createdAt: 1, updatedAt: 1 } } };
    const r = load(mem({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, savedAt: 1, data: v1 }) }));
    expect(r.kind).toBe('migrated');
    expect(r.data.issues.a.labelIds).toEqual(['l_bug']);
    expect(r.data.projects).toEqual([]);
    expect(r.data.issues.a.sortOrder).toBe(1000);
  });

  it('reports quota errors instead of throwing', () => {
    const kv = mem();
    kv.setItem = () => { const e = new Error('full'); (e as Error & { name: string }).name = 'QuotaExceededError'; throw e; };
    expect(save(kv, createSeed())).toEqual({ ok: false, error: 'quota' });
  });
});
