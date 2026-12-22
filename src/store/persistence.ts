import { createSeed } from '../domain/seed';
import type { WorkspaceData } from '../domain/types';

export const STORAGE_KEY = 'tracklane:workspace';
export const SCHEMA_VERSION = 2;

interface Envelope { schemaVersion: number; savedAt: number; data: unknown }

export type LoadResult =
  | { kind: 'fresh'; data: WorkspaceData }
  | { kind: 'restored'; data: WorkspaceData; savedAt: number }
  | { kind: 'migrated'; data: WorkspaceData; from: number }
  | { kind: 'recovered'; data: WorkspaceData; reason: string };

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

/** v1 stored labels as a single `label` string and had no projects/dueDate. */
function migrate(version: number, raw: any): WorkspaceData {
  let d = raw;
  if (version < 2) {
    const issues: Record<string, unknown> = {};
    for (const [id, i] of Object.entries<any>(d.issues ?? {})) {
      issues[id] = {
        ...i,
        labelIds: i.labelIds ?? (i.label ? [i.label] : []),
        projectId: i.projectId ?? null,
        dueDate: i.dueDate ?? null,
        sortOrder: i.sortOrder ?? i.number * 1000,
      };
      delete (issues[id] as any).label;
    }
    d = { ...d, issues, projects: d.projects ?? [] };
  }
  return d as WorkspaceData;
}

export function isWorkspace(d: any): d is WorkspaceData {
  return !!d && typeof d === 'object' && typeof d.teamKey === 'string' && typeof d.nextNumber === 'number'
    && d.issues && typeof d.issues === 'object' && Array.isArray(d.members) && Array.isArray(d.labels) && Array.isArray(d.projects)
    && Object.values<any>(d.issues).every((i) => typeof i?.id === 'string' && typeof i?.title === 'string' && Array.isArray(i?.labelIds));
}

export function load(kv: KV | null): LoadResult {
  if (!kv) return { kind: 'fresh', data: createSeed() };
  let raw: string | null;
  try { raw = kv.getItem(STORAGE_KEY); } catch { return { kind: 'recovered', data: createSeed(), reason: 'Storage is unavailable (private mode?). Changes will stay in this tab.' }; }
  if (!raw) return { kind: 'fresh', data: createSeed() };
  try {
    const env = JSON.parse(raw) as Envelope;
    if (typeof env?.schemaVersion !== 'number') throw new Error('missing schemaVersion');
    if (env.schemaVersion > SCHEMA_VERSION) throw new Error(`saved by a newer version (v${env.schemaVersion})`);
    const data = env.schemaVersion < SCHEMA_VERSION ? migrate(env.schemaVersion, env.data) : (env.data as WorkspaceData);
    if (!isWorkspace(data)) throw new Error('shape check failed');
    return env.schemaVersion < SCHEMA_VERSION
      ? { kind: 'migrated', data, from: env.schemaVersion }
      : { kind: 'restored', data, savedAt: env.savedAt };
  } catch (e) {
    // Keep the broken payload so nothing is silently destroyed.
    try { kv.setItem(`${STORAGE_KEY}:corrupt-backup`, raw); } catch { /* ignore */ }
    return { kind: 'recovered', data: createSeed(), reason: `Saved data could not be read (${(e as Error).message}). A backup was kept and the demo workspace was restored.` };
  }
}

export type SaveResult = { ok: true; savedAt: number } | { ok: false; error: 'quota' | 'unavailable' };

export function save(kv: KV | null, data: WorkspaceData, now = Date.now()): SaveResult {
  if (!kv) return { ok: false, error: 'unavailable' };
  try {
    kv.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, savedAt: now, data } satisfies Envelope));
    return { ok: true, savedAt: now };
  } catch (e) {
    const name = (e as DOMException)?.name;
    return { ok: false, error: name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ? 'quota' : 'unavailable' };
  }
}

export function parseExternal(raw: string | null): WorkspaceData | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Envelope;
    return env.schemaVersion === SCHEMA_VERSION && isWorkspace(env.data) ? env.data : null;
  } catch { return null; }
}

export function safeStorage(): KV | null {
  try {
    const k = '__tracklane_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch { return null; }
}
