import type { LiveState, LiveUpdate, OverwatchConfig, Roster } from "./types";

async function j<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  config: () => fetch("/api/config", { cache: "no-store" }).then((r) => j<OverwatchConfig>(r)),
  saveConfig: (c: Partial<OverwatchConfig>) => fetch("/api/config", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(c) }).then((r) => j<OverwatchConfig>(r)),
  roster: () => fetch("/api/roster", { cache: "no-store" }).then((r) => j<Roster>(r)),
  saveRoster: (r: Roster) => fetch("/api/roster", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(r) }).then((x) => j<Roster>(x)),
  live: () => fetch("/api/live", { cache: "no-store" }).then((r) => j<LiveState>(r)),
  postLive: (u: LiveUpdate) => fetch("/api/live", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(u) }).then((r) => j<LiveState>(r)),
  clearLive: () => fetch("/api/live", { method: "DELETE" }).then((r) => j<LiveState>(r)),
};

export function timeAgo(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return `${h} h ago`;
}
