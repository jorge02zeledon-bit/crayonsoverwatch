import { getRoster } from "./store";
import { keys, readJson, writeJson } from "./store";
import { emptyLive, type LiveState, type LiveUpdate } from "./types";

/**
 * Live positions. Two backends:
 *  - LIVE_ENDPOINT (a Cloudflare Worker with a Durable Object, see worker/): every
 *    update is serialized, and reads are instant.
 *  - Vercel Blob (default): read-merge-write of a small JSON document. Fine for a
 *    handful of cameras; concurrent posts within the same second may race.
 */
function workerConfigured(): boolean {
  return Boolean(process.env.LIVE_ENDPOINT && process.env.LIVE_SECRET);
}

async function workerFetch(path: string, init?: RequestInit): Promise<LiveState> {
  const base = (process.env.LIVE_ENDPOINT as string).replace(/\/$/, "");
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.LIVE_SECRET}`, ...(init?.headers || {}) },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Live service error ${res.status}`);
  return (await res.json()) as LiveState;
}

export function applyUpdate(state: LiveState, update: LiveUpdate, badgeToKid: Map<string, string>): LiveState {
  const now = Date.now();
  const next: LiveState = { kids: { ...state.kids }, cameras: { ...state.cameras }, updatedAt: now };
  if (update.cameraId && typeof update.count === "number") {
    next.cameras[update.cameraId] = { count: Math.max(0, Math.round(update.count)), at: now, detector: update.detector || "unknown" };
  }
  if (update.cameraId && update.badges?.length) {
    for (const b of update.badges) {
      const kidId = badgeToKid.get(b.badge.trim().toUpperCase());
      if (!kidId) continue;
      const prev = next.kids[kidId];
      const at = Math.min(now, b.at || now);
      if (!prev || prev.at <= at) next.kids[kidId] = { cameraId: update.cameraId, at, via: "badge" };
    }
  }
  if (update.place) {
    if (update.place.cameraId) next.kids[update.place.kidId] = { cameraId: update.place.cameraId, at: now, via: update.place.via || "manual" };
    else delete next.kids[update.place.kidId];
  }
  return next;
}

export async function getLive(): Promise<LiveState> {
  if (workerConfigured()) return workerFetch("/state");
  return readJson<LiveState>(keys.live(), emptyLive());
}

export async function postLive(update: LiveUpdate): Promise<LiveState> {
  const roster = await getRoster();
  const badgeToKid = new Map(roster.kids.map((k) => [k.badge.toUpperCase(), k.id]));
  if (workerConfigured()) {
    // The worker does not know the roster, so badges are resolved here first.
    const resolved: LiveUpdate & { kids?: { kidId: string; at: number }[] } = { ...update };
    if (update.badges) {
      resolved.kids = update.badges
        .map((b) => ({ kidId: badgeToKid.get(b.badge.trim().toUpperCase()) || "", at: b.at }))
        .filter((k) => k.kidId);
      delete resolved.badges;
    }
    return workerFetch("/update", { method: "POST", body: JSON.stringify(resolved) });
  }
  const current = await readJson<LiveState>(keys.live(), emptyLive());
  const next = applyUpdate(current, update, badgeToKid);
  await writeJson(keys.live(), next);
  return next;
}

export async function clearLive(): Promise<LiveState> {
  if (workerConfigured()) return workerFetch("/clear", { method: "POST" });
  const next = emptyLive();
  await writeJson(keys.live(), next);
  return next;
}
