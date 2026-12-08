import { del, list, put } from "@vercel/blob";
import { dataPrefix } from "./admin-auth";
import { emptyConfig, emptyRoster, type OverwatchConfig, type Roster } from "./types";

/**
 * Small JSON documents kept in Vercel Blob. Every save writes a new, uniquely
 * named blob and the newest one wins: overwriting in place would serve the old
 * copy from the CDN for up to a minute. Older copies are deleted after a write.
 * Without a Blob token (local dev) the documents live in memory.
 */
const g = globalThis as typeof globalThis & { __cowMemory?: Map<string, unknown> };
// Kept on globalThis so every route bundle in the same process shares one copy.
const memory = (g.__cowMemory ??= new Map<string, unknown>());

export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

type Version = { url: string; pathname: string; uploadedAt: Date };

/** All stored versions of a document, newest first. */
async function versions(key: string): Promise<Version[]> {
  const out: Version[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `${key}-`, limit: 100, cursor });
    for (const b of page.blobs) if (b.pathname.startsWith(`${key}-`) && b.pathname.endsWith(".json")) out.push(b);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  if (!blobConfigured()) return (memory.get(key) as T | undefined) ?? fallback;
  const [latest] = await versions(key);
  if (!latest) return fallback;
  const res = await fetch(latest.url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Blob read failed (${res.status}) for ${key}`);
  return (await res.json()) as T;
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  if (!blobConfigured()) {
    memory.set(key, value);
    return;
  }
  const written = await put(`${key}.json`, JSON.stringify(value), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json",
  });
  // Tidy older copies; a failure here only leaves extra files behind.
  try {
    const old = (await versions(key)).filter((v) => v.url !== written.url && v.uploadedAt.getTime() <= Date.now());
    if (old.length) await del(old.map((v) => v.url));
  } catch {
    /* ignore */
  }
}

export const keys = {
  config: () => `${dataPrefix()}/config`,
  roster: () => `${dataPrefix()}/roster`,
  live: () => `${dataPrefix()}/live`,
  modelFolder: () => `${dataPrefix()}/models`,
};

export const getConfig = () => readJson<OverwatchConfig>(keys.config(), emptyConfig());
export const saveConfig = (c: OverwatchConfig) => writeJson(keys.config(), { ...c, updatedAt: new Date().toISOString() });
export const getRoster = () => readJson<Roster>(keys.roster(), emptyRoster());
export const saveRoster = (r: Roster) => writeJson(keys.roster(), { ...r, updatedAt: new Date().toISOString() });
