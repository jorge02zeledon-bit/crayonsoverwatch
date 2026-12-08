import { list, put } from "@vercel/blob";
import { dataPrefix } from "./admin-auth";
import { emptyConfig, emptyRoster, type OverwatchConfig, type Roster } from "./types";

/**
 * Small JSON documents kept in Vercel Blob. Without a Blob token (local dev
 * before `vercel env pull`) they live in memory and reset on restart.
 */
const g = globalThis as typeof globalThis & { __cowUrlCache?: Map<string, string>; __cowMemory?: Map<string, unknown> };
// Kept on globalThis so every route bundle in the same process shares one copy.
const urlCache = (g.__cowUrlCache ??= new Map<string, string>());
const memory = (g.__cowMemory ??= new Map<string, unknown>());

export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function resolveUrl(key: string): Promise<string | null> {
  const cached = urlCache.get(key);
  if (cached) return cached;
  const { blobs } = await list({ prefix: key, limit: 5 });
  const hit = blobs.find((b) => b.pathname === key);
  if (!hit) return null;
  urlCache.set(key, hit.url);
  return hit.url;
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  if (!blobConfigured()) return (memory.get(key) as T | undefined) ?? fallback;
  const url = await resolveUrl(key);
  if (!url) return fallback;
  const res = await fetch(`${url}?t=${Date.now()}`, { cache: "no-store" });
  if (res.status === 404) {
    urlCache.delete(key);
    return fallback;
  }
  if (!res.ok) throw new Error(`Blob read failed (${res.status}) for ${key}`);
  return (await res.json()) as T;
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  if (!blobConfigured()) {
    memory.set(key, value);
    return;
  }
  const blob = await put(key, JSON.stringify(value), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
  urlCache.set(key, blob.url);
}

export const keys = {
  config: () => `${dataPrefix()}/config.json`,
  roster: () => `${dataPrefix()}/roster.json`,
  live: () => `${dataPrefix()}/live.json`,
  modelFolder: () => `${dataPrefix()}/models`,
};

export const getConfig = () => readJson<OverwatchConfig>(keys.config(), emptyConfig());
export const saveConfig = (c: OverwatchConfig) => writeJson(keys.config(), { ...c, updatedAt: new Date().toISOString() });
export const getRoster = () => readJson<Roster>(keys.roster(), emptyRoster());
export const saveRoster = (r: Roster) => writeJson(keys.roster(), { ...r, updatedAt: new Date().toISOString() });
